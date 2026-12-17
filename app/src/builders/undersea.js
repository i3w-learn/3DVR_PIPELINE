/**
 * What makes a sea bed alive: light from the surface, small fish, bubbles.
 *
 *   caustics     the net of bright lines the waves throw on the sand, sliding
 *                and flickering: the one thing that says the sun is shining
 *                through moving water
 *   sunrays      shafts of light slanting down through the blue
 *   shoal        a crowd of small fish turning together in the distance
 *   bubbletrail  the bubbles a swimmer leaves, rising from where it was
 *   bubblering   a ring of air, the way a dolphin blows one, growing as it waits
 *   starline     a gold line that draws a star round a starfish
 *
 * All of them run on the lesson's clock (lesson-seconds.js), so every headset
 * sees the same bubbles and the teacher's Pause holds the sea still. Each is
 * one drawing instruction.
 */

import { partSecond, placeAt, readPath } from '../behaviours/perform.js';
import { lessonSeconds, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/* ----------------------------------------------------------------- caustics */

/**
 * The net of light, as a picture that joins itself edge to edge: bright where
 * two cells of a scatter of points meet. Two copies slid over each other, and
 * the darker of the two taken at every dot, is a net that never repeats.
 */
let net = null;
function netPicture() {
  if (net) return net;
  const SIZE = 256, CELLS = 7;
  const random = seeded(77);
  const points = Array.from({ length: CELLS * CELLS }, (_, i) => [((i % CELLS) + 0.15 + random() * 0.7) / CELLS, (Math.floor(i / CELLS) + 0.15 + random() * 0.7) / CELLS]);
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const u = x / SIZE, v = y / SIZE;
      let one = 9, two = 9;
      for (const [px, py] of points) {
        let dx = Math.abs(px - u), dy = Math.abs(py - v);
        if (dx > 0.5) dx = 1 - dx;
        if (dy > 0.5) dy = 1 - dy;
        const d = Math.hypot(dx, dy) * CELLS;
        if (d < one) { two = one; one = d; } else if (d < two) two = d;
      }
      const edge = Math.max(0, 1 - (two - one) * 1.9) ** 2.4;
      const o = (y * SIZE + x) * 4;
      data[o] = data[o + 1] = data[o + 2] = Math.round(edge * 255);
      data[o + 3] = 255;
    }
  }
  net = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  net.wrapS = net.wrapT = THREE.RepeatWrapping;
  net.magFilter = THREE.LinearFilter;
  net.minFilter = THREE.LinearMipmapLinearFilter;
  net.generateMipmaps = true;
  net.anisotropy = 4;
  net.needsUpdate = true;
  return net;
}

AFRAME.registerComponent('caustics', {
  schema: {
    /** Metres from the middle to where the light has faded out. */
    radius: { type: 'number', default: 16 },
    /** Metres across one cell-patch of the net. */
    tile: { type: 'number', default: 3.4 },
    strength: { type: 'number', default: 0.42 },
    color: { type: 'color', default: '#d8fff6' },
    lift: { type: 'number', default: 0.02 },
  },

  init() {
    const { radius, tile, strength, color, lift } = this.data;
    this.uniforms = {
      uNet: { value: netPicture() }, uTime: { value: 0 }, uStrength: { value: strength }, uColour: { value: new THREE.Color(color) },
      uScale: { value: 1 / tile }, uRadius: { value: radius },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vAt; void main() { vAt = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uNet; uniform float uTime; uniform float uStrength; uniform vec3 uColour; uniform float uScale; uniform float uRadius;
        varying vec2 vAt;
        void main() {
          vec2 p = vAt * uScale;
          p += 0.06 * vec2(sin(p.y * 5.0 + uTime * 0.7), cos(p.x * 5.0 + uTime * 0.6));
          float a = texture2D(uNet, p + uTime * vec2(0.021, 0.013)).r;
          float b = texture2D(uNet, p * 0.83 + vec2(0.37, 0.61) - uTime * vec2(0.017, 0.024)).r;
          float light = min(a, b) * 1.6 + a * b * 0.6;
          float far = 1.0 - smoothstep(uRadius * 0.35, uRadius, length(vAt));
          gl_FragColor = vec4(uColour * light * uStrength * far, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 40).rotateX(-Math.PI / 2), material);
    mesh.position.y = lift;
    mesh.renderOrder = 1;
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  tick() { this.uniforms.uTime.value = lessonSeconds() % 3600; },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ sunrays */

AFRAME.registerComponent('sunrays', {
  schema: {
    count: { type: 'int', default: 9 },
    /** The box the shafts come down in: metres across, deep and high; the entity stands at the middle of its floor. */
    width: { type: 'number', default: 22 },
    depth: { type: 'number', default: 10 },
    height: { type: 'number', default: 12 },
    /** How far a shaft leans, in metres sideways from its foot to its top. */
    lean: { type: 'number', default: -4 },
    color: { type: 'color', default: '#c9fff2' },
    opacity: { type: 'number', default: 0.2 },
    seed: { type: 'int', default: 6 },
  },

  init() {
    const { count, width, depth, height, lean, color, opacity, seed } = this.data;
    const random = seeded(seed);
    const position = [], uv = [], phase = [], index = [];
    for (let i = 0; i < count; i += 1) {
      const x = ((i + 0.2 + random() * 0.6) / count - 0.5) * width, z = (random() - 0.5) * depth;
      const wide = 0.5 + random() * 1.1, p = random() * TAU;
      const first = position.length / 3;
      position.push(x - wide, 0, z, x + wide, 0, z, x + lean + wide * 0.45, height, z, x + lean - wide * 0.45, height, z);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      phase.push(p, p, p, p);
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phase, 1));
    geometry.setIndex(index);
    this.uniforms = { uTime: { value: 0 }, uColour: { value: new THREE.Color(color) }, uOpacity: { value: opacity } };
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: /* glsl */ `
        attribute float aPhase; uniform float uTime; varying vec2 vUv; varying float vThere;
        void main() {
          vUv = uv;
          vThere = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 0.55 + aPhase)) * (0.6 + 0.4 * sin(uTime * 0.23 + aPhase * 2.7));
          vec3 p = position;
          p.x += sin(uTime * 0.2 + aPhase) * 0.5;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColour; uniform float uOpacity; varying vec2 vUv; varying float vThere;
        void main() {
          float side = sin(vUv.x * 3.14159);
          gl_FragColor = vec4(uColour * side * side * smoothstep(0.0, 0.35, vUv.y) * (0.35 + 0.65 * vUv.y) * uOpacity * vThere, 1.0);
        }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.userData.castShadow = false;
    mesh.userData.receiveShadow = false;
    this.el.setObject3D('mesh', mesh);
  },

  tick() { this.uniforms.uTime.value = lessonSeconds() % 3600; },

  remove() {
    const mesh = this.el.getObject3D('mesh');
    mesh?.geometry.dispose();
    mesh?.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* -------------------------------------------------------------------- shoal */

/** A small reef fish, nose to +z, a hand long: a flat spindle with a forked tail and a fin. */
function smallFish() {
  const outline = [[0.5, 0], [0.36, 0.11], [0.12, 0.17], [-0.14, 0.13], [-0.32, 0.045], [-0.5, 0.16], [-0.44, 0], [-0.5, -0.16], [-0.32, -0.045], [-0.14, -0.13], [0.12, -0.17], [0.36, -0.1]];
  const position = [], index = [];
  // Two sides pushed out in the middle, so the light finds a round body.
  for (const side of [1, -1]) {
    const first = position.length / 3;
    position.push(side * 0.07, 0.01, 0.1);
    outline.forEach(([z, y]) => position.push(0, y, z));
    outline.forEach((_, i) => {
      const a = first + 1 + i, b = first + 1 + ((i + 1) % outline.length);
      index.push(...(side > 0 ? [first, a, b] : [first, b, a]));
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

AFRAME.registerComponent('shoal', {
  schema: {
    count: { type: 'int', default: 40 },
    /** The ring the shoal goes round: metres across it and deep, about the entity, and seconds for once round. */
    across: { type: 'number', default: 9 },
    deep: { type: 'number', default: 4 },
    period: { type: 'number', default: 26 },
    /** How far the fish spread from the middle of the shoal. */
    spread: { type: 'number', default: 1.5 },
    size: { type: 'number', default: 0.34 },
    color: { type: 'color', default: '#ffd24a' },
    back: { type: 'color', default: '#2d7fd6' },
    seed: { type: 'int', default: 9 },
  },

  init() {
    const { count, spread, size, color, back, seed } = this.data;
    const random = seeded(seed);
    this.material = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide });
    this.uniforms = { uTime: { value: 0 } };
    this.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.uniforms.uTime;
      // The tail beats: the further back a corner is, the more it swings.
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.x += sin(uTime * 11.0 + float(gl_InstanceID) * 1.7 + position.z * 4.0) * 0.16 * pow(clamp(0.45 - position.z, 0.0, 1.0), 1.5);');
    };
    this.mesh = new THREE.InstancedMesh(smallFish(), this.material, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.userData.castShadow = false;
    const a = new THREE.Color(color), b = new THREE.Color(back);
    this.fish = Array.from({ length: count }, (_, i) => {
      this.mesh.setColorAt(i, a.clone().lerp(b, random() < 0.3 ? 0.85 : random() * 0.15));
      const r = spread * Math.cbrt(random()), t = random() * TAU, h = (random() - 0.5) * 2;
      return { x: Math.cos(t) * r * Math.sqrt(1 - h * h), y: h * r * 0.6, z: Math.sin(t) * r * Math.sqrt(1 - h * h), late: (random() - 0.5) * 0.035, p: random() * TAU, s: size * (0.75 + random() * 0.5) };
    });
    this.el.setObject3D('mesh', this.mesh);
    this.m = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
  },

  /** Where the middle of the shoal is, `u` of the way round. */
  middle(u, out) {
    const a = u * TAU;
    return out.set(Math.cos(a) * this.data.across / 2, Math.sin(a * 2 + 1) * 0.5, Math.sin(a) * this.data.deep / 2);
  },

  tick() {
    const t = lessonSeconds();
    this.uniforms.uTime.value = t % 600;
    const u = t / this.data.period;
    this.ahead ??= new THREE.Vector3();
    this.fish.forEach((f, i) => {
      // Each is a little ahead of or behind the rest, and wanders in its own place in the crowd.
      this.middle(u + f.late, this.p);
      this.middle(u + f.late + 0.012, this.ahead);
      const vx = this.ahead.x - this.p.x, vy = this.ahead.y - this.p.y, vz = this.ahead.z - this.p.z;
      this.p.x += f.x + Math.sin(t * 0.9 + f.p) * 0.16;
      this.p.y += f.y + Math.sin(t * 1.1 + f.p * 2) * 0.12;
      this.p.z += f.z + Math.cos(t * 0.8 + f.p) * 0.16;
      this.e.set(-Math.atan2(vy, Math.hypot(vx, vz)) * 0.8, Math.atan2(vx, vz) + Math.sin(t * 1.3 + f.p) * 0.16, 0);
      this.mesh.setMatrixAt(i, this.m.compose(this.p, this.q.setFromEuler(this.e), this.s.setScalar(f.s)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------ bubbles */

/** A bubble, painted once: a thin bright rim, a glint at the top left, nearly nothing in the middle. */
let bubble = null;
function bubblePicture() {
  if (bubble) return bubble;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const rim = ctx.createRadialGradient(32, 32, 6, 32, 32, 30);
  rim.addColorStop(0, 'rgba(255,255,255,0.1)'); rim.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  rim.addColorStop(0.88, 'rgba(255,255,255,0.95)'); rim.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rim; ctx.fillRect(0, 0, 64, 64);
  const glint = ctx.createRadialGradient(22, 20, 0, 22, 20, 8);
  glint.addColorStop(0, 'rgba(255,255,255,1)'); glint.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glint; ctx.fillRect(0, 0, 64, 64);
  bubble = new THREE.CanvasTexture(canvas);
  return bubble;
}

AFRAME.registerComponent('bubbletrail', {
  schema: {
    /** The id of the swimmer: a lesson object with a `perform`. */
    of: { type: 'string' },
    count: { type: 'int', default: 40 },
    /** Seconds a bubble lives, and how fast it rises, in metres a second. */
    life: { type: 'number', default: 2.8 },
    rise: { type: 'number', default: 0.75 },
    size: { type: 'number', default: 0.09 },
    /** Metres from the swimmer's own place to where the bubbles come from: up, and forward (its mouth). */
    up: { type: 'number', default: 0.4 },
    forward: { type: 'number', default: 0.5 },
    /** Seconds of the part it blows in, as "from to" (all of it if left out). */
    during: { type: 'string', default: '' },
    seed: { type: 'int', default: 2 },
  },

  init() {
    const { count, size, seed, during } = this.data;
    const random = seeded(seed);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(geometry, new THREE.PointsMaterial({ map: bubblePicture(), color: '#eafcff', size, transparent: true, opacity: 0.85, depthWrite: false, alphaTest: 0.02 }));
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.each = Array.from({ length: count }, () => ({ x: (random() - 0.5) * 0.22, y: (random() - 0.5) * 0.16, z: (random() - 0.5) * 0.22, p: random() * TAU, q: 0.7 + random() * 0.6 }));
    const [from = 0, to = Infinity] = during.trim() ? during.trim().split(/\s+/).map(Number) : [];
    this.blows = [from, to];
    this.at = { x: 0, y: 0, z: 0 }; this.next = { x: 0, y: 0, z: 0 };
    this.el.setObject3D('mesh', this.points);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    if (!this.read) {
      const score = document.getElementById(this.data.of)?.getAttribute('perform');
      if (!score) return;
      this.read = readPath(JSON.parse(score));
    }
    const { count, life, rise, up, forward } = this.data;
    const every = life / count, now = stepSeconds(), latest = Math.floor(now / every);
    const place = this.points.geometry.attributes.position;
    let there = 0; // only the bubbles that are there are drawn
    for (let k = 0; k < count; k += 1) {
      const n = latest - k, made = n * every;
      const one = this.each[((n % count) + count) % count];
      const part = made >= 0 ? partSecond(this.read.loop, made) : -1;
      if (part < this.blows[0] || part > this.blows[1]) continue;
      placeAt(this.read, part, this.at);
      placeAt(this.read, part + 0.05, this.next);
      const dx = this.next.x - this.at.x, dz = this.next.z - this.at.z, long = Math.hypot(dx, dz) || 1;
      const age = now - made;
      place.setXYZ(there,
        this.at.x + (dx / long) * forward + one.x + Math.sin(age * 5 + one.p) * 0.04,
        this.at.y + up + one.y + rise * one.q * age,
        this.at.z + (dz / long) * forward + one.z + Math.cos(age * 4 + one.p) * 0.04);
      there += 1;
    }
    this.points.geometry.setDrawRange(0, there);
    place.needsUpdate = true;
  },

  remove() {
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

AFRAME.registerComponent('bubblering', {
  schema: {
    /** Seconds of the step: blown at `from`, broken at `to`, and again every `every` seconds (0: once). */
    from: { type: 'number', default: 1.5 },
    to: { type: 'number', default: 4 },
    every: { type: 'number', default: 0 },
    /** Metres across it when it is blown and when it is at its widest. */
    small: { type: 'number', default: 0.35 },
    wide: { type: 'number', default: 1.7 },
    color: { type: 'color', default: '#e9fdff' },
  },

  init() {
    const { color } = this.data;
    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.045, 14, 56),
      new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.8, roughness: 0.05, metalness: 0.25, emissive: '#9fe9ff', emissiveIntensity: 0.4, depthWrite: false }),
    );
    this.ring.userData.castShadow = false;
    this.uniforms = { uTime: { value: 0 } };
    this.ring.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.uniforms.uTime;
      // Air in water is never still: the ring wobbles all the way round.
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float a = atan(position.y, position.x);
          transformed += normal * (0.013 * sin(a * 7.0 + uTime * 6.0) + 0.009 * sin(a * 11.0 - uTime * 8.0));
          transformed.z += 0.02 * sin(a * 3.0 + uTime * 3.0);`);
    };
    // When the dolphin goes through, the ring breaks into bubbles.
    const COUNT = 46, random = seeded(8);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.bits = new THREE.Points(geometry, new THREE.PointsMaterial({ map: bubblePicture(), color: '#f2feff', size: 0.12, transparent: true, depthWrite: false, alphaTest: 0.02 }));
    this.bits.frustumCulled = false;
    this.bits.renderOrder = 5;
    this.each = Array.from({ length: COUNT }, (_, i) => ({ a: ((i + random()) / COUNT) * TAU, out: 0.1 + random() * 0.5, off: (random() - 0.5) * 0.9, up: 0.3 + random() * 0.8 }));
    const group = new THREE.Group();
    group.add(this.ring, this.bits);
    this.el.setObject3D('mesh', group);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const { from, to, every, small, wide } = this.data;
    let t = stepSeconds();
    if (every > 0) t %= every;
    const there = t >= from && t < to;
    this.ring.visible = there;
    if (there) {
      const u = (t - from) / (to - from);
      const across = small + (wide - small) * smooth(u * 1.5);
      this.ring.scale.set(across, across, across * 0.9);
      this.ring.material.opacity = 0.85 * smooth((t - from) / 0.25);
      this.uniforms.uTime.value = t;
    }
    const age = t - to, broken = age >= 0 && age < 1.7;
    this.bits.visible = broken;
    if (!broken) return;
    const place = this.bits.geometry.attributes.position;
    this.each.forEach((b, i) => {
      const r = wide / 2 + b.out * (1 - Math.exp(-age * 3));
      place.setXYZ(i, Math.cos(b.a) * r, Math.sin(b.a) * r + b.up * age * 0.8, b.off * (1 - Math.exp(-age * 3)));
    });
    place.needsUpdate = true;
    this.bits.material.opacity = 1 - smooth((age - 0.7) / 1);
  },

  remove() {
    for (const one of [this.ring, this.bits]) { one.geometry.dispose(); one.material.dispose(); }
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- starline */

AFRAME.registerComponent('starline', {
  schema: {
    /** Metres from the middle to a point of the star, and the share of that to the dips between. */
    radius: { type: 'number', default: 0.9 },
    dip: { type: 'number', default: 0.42 },
    thick: { type: 'number', default: 0.028 },
    /** Seconds of the step it begins to draw itself at, and how long it takes. */
    from: { type: 'number', default: 1.9 },
    over: { type: 'number', default: 1.3 },
    /** Degrees the star is turned, to lie on the starfish's own arms. */
    turn: { type: 'number', default: 0 },
    color: { type: 'color', default: '#ffc414' },
  },

  init() {
    const { radius, dip, thick, turn, color } = this.data;
    const corners = [];
    for (let i = 0; i < 10; i += 1) {
      const a = Math.PI / 2 + THREE.MathUtils.degToRad(turn) + (i / 10) * TAU, r = radius * (i % 2 ? dip : 1);
      corners.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
    }
    // Straight runs with a joint at each corner, one after the other, so drawing the first part of the list draws the first part of the star.
    const position = [], normal = [];
    const bar = new THREE.CylinderGeometry(thick, thick, 1, 8, 1).toNonIndexed(), joint = new THREE.SphereGeometry(thick * 1.25, 8, 6).toNonIndexed();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
    const add = (g, matrix) => {
      const p = g.getAttribute('position'), n = g.getAttribute('normal');
      for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(matrix); position.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).transformDirection(matrix); normal.push(v.x, v.y, v.z); }
    };
    const PIECES = 5;
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 10];
      add(joint, m.makeTranslation(a.x, a.y, a.z));
      for (let k = 0; k < PIECES; k += 1) {
        const from = a.clone().lerp(b, k / PIECES), to = a.clone().lerp(b, (k + 1) / PIECES);
        q.setFromUnitVectors(up, v.subVectors(to, from).normalize());
        add(bar, m.compose(from.clone().add(to).multiplyScalar(0.5), q, new THREE.Vector3(1, from.distanceTo(to), 1)));
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    this.corners = position.length / 3;
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }));
    this.mesh.userData.castShadow = false;
    this.el.setObject3D('mesh', this.mesh);
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const { from, over } = this.data;
    const t = stepSeconds();
    const drawn = clamp01((t - from) / over);
    this.mesh.visible = drawn > 0;
    this.mesh.geometry.setDrawRange(0, Math.floor((this.corners * drawn) / 3) * 3);
    // Whole, it twinkles.
    this.gold ??= this.mesh.material.color.clone();
    this.mesh.material.color.copy(this.gold).multiplyScalar(drawn === 1 ? 1 + 0.3 * Math.max(0, Math.sin((t - from - over) * 4)) : 1);
  },

  remove() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});
