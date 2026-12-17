/**
 * The dinosaur park's surprises: what moves there that is not a dinosaur.
 *
 *   dinonest    three speckled eggs that stir now and then. One has a crack
 *               that grows step by step, and at the very end it opens
 *   tremor      rings in a puddle by the child, one for each step of something
 *               very heavy that has not been seen yet
 *   lavashow    the volcano going off: a fountain of sparks, a glow, and then
 *               ash drifting down round the child
 *   feathers    a few left hanging in the air by somebody very fast
 *   roperail    the low rope rail the child looks over
 *   fossil      a skeleton under the earth, and the earth brushed off it
 *   holdlegs    makes the walking animals stand still when the teacher pauses
 *
 * ## Delight, not fright
 *
 * This lesson is for children of five and is locked until it has been tried
 * with some. So every surprise is something they find and not something that
 * happens to them: it is small, or it is far off, it begins slowly, and it
 * gives them time to point at it. Nothing comes over the rail.
 *
 * All of it is worked out from the lesson's clock (lesson-seconds.js): thirty
 * headsets see the egg stir at the same moment, and Pause holds it.
 */

import { dinoPlan } from './dino-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { seeded } from './random.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const quiet = (mesh) => { mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return mesh; };

/* ----------------------------------------------------------------- dinonest */

/** The shell: cream and olive, with brown speckles thicker at the blunt end. Painted once. */
let shellPicture = null;
function paintShell() {
  if (shellPicture) return shellPicture;
  const W = 256, H = 256, random = seeded(41);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, '#cdb98a'); base.addColorStop(1, '#8f8658');
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i += 1) {
    const y = H * random() ** 0.8, r = 0.8 + random() ** 3 * 6;
    ctx.fillStyle = ['rgba(96,70,40,0.55)', 'rgba(74,84,52,0.5)', 'rgba(140,108,64,0.45)'][Math.floor(random() * 3)];
    const x = random() * W;
    for (const dx of [-W, 0, W]) { ctx.beginPath(); ctx.ellipse(x + dx, y, r, r * (0.6 + random() * 0.5), random() * 3, 0, TAU); ctx.fill(); }
  }
  shellPicture = new THREE.CanvasTexture(canvas);
  shellPicture.colorSpace = THREE.SRGBColorSpace;
  shellPicture.wrapS = THREE.RepeatWrapping;
  return shellPicture;
}

/** How far out an egg's shell is at a height `v` of it (0 foot, 1 top), for an egg one metre tall. */
const eggOut = (v) => 0.385 * Math.sqrt(Math.max(0, 1 - ((v - 0.45) / (v < 0.45 ? 0.45 : 0.55)) ** 2));
/** Where the egg that hatches breaks: a jagged line round it. */
const breakAt = (a) => 0.6 + 0.035 * (Math.abs(((a * 11) / TAU) % 1 - 0.5) * 4 - 1) + 0.02 * Math.sin(a * 2 + 1);

/** Part of an egg's shell, between two heights (each a function of the way round). One metre tall, its foot at 0. */
function shell(from, to, rows) {
  const ROUND = 33, position = [], uv = [], index = [];
  for (let r = 0; r <= rows; r += 1) {
    for (let k = 0; k <= ROUND; k += 1) {
      const a = (k / ROUND) * TAU, v = from(a) + (to(a) - from(a)) * (r / rows), out = eggOut(v);
      position.push(Math.cos(a) * out, v, Math.sin(a) * out);
      uv.push((k / ROUND) * 2, v);
    }
  }
  for (let r = 0; r < rows; r += 1) for (let k = 0; k < ROUND; k += 1) { const a = r * (ROUND + 1) + k, b = a + ROUND + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The crack: a thin dark ribbon lying on the shell along the line it will break at, with a few branches. Drawn from its beginning, so it can grow. */
function crack() {
  const position = [], index = [];
  const on = (a, v, lift = 1.012) => { const out = eggOut(v) * lift; return [Math.cos(a) * out, v, Math.sin(a) * out]; };
  const piece = (a0, v0, a1, v1, w0, w1) => {
    const first = position.length / 3;
    const da = a1 - a0, dv = v1 - v0, long = Math.hypot(da * 0.36, dv) || 1, na = (-dv / long) / 0.36, nv = (da * 0.36) / long;
    position.push(...on(a0 - na * w0, v0 - nv * w0), ...on(a0 + na * w0, v0 + nv * w0), ...on(a1 - na * w1, v1 - nv * w1), ...on(a1 + na * w1, v1 + nv * w1));
    index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3, first, first + 2, first + 1, first + 2, first + 3, first + 1);
  };
  // Outwards from the side the child sees, both ways at once, round to the back.
  const random = seeded(6), STEPS = 44, FRONT = Math.PI / 2;
  for (let i = 0; i < STEPS; i += 1) {
    for (const way of [1, -1]) {
      const a0 = FRONT + (way * i * Math.PI) / STEPS, a1 = FRONT + (way * (i + 1) * Math.PI) / STEPS;
      piece(a0, breakAt(a0), a1, breakAt(a1), 0.0075, 0.0075);
      if (i % 5 === 2) { const up = random() < 0.5 ? 1 : -1, bend = (random() - 0.5) * 0.3; piece(a1, breakAt(a1), a1 + bend * 0.5, breakAt(a1) + up * 0.06, 0.006, 0.004); piece(a1 + bend * 0.5, breakAt(a1) + up * 0.06, a1 + bend, breakAt(a1) + up * 0.115, 0.004, 0.001); }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
}

AFRAME.registerComponent('dinonest', {
  init() {
    const plan = dinoPlan();
    this.plan = plan;
    const skin = new THREE.MeshStandardMaterial({ map: paintShell(), roughness: 0.55, metalness: 0 });
    const inside = new THREE.MeshStandardMaterial({ color: '#f3ead0', roughness: 0.9, side: THREE.BackSide });
    const whole = shell(() => 0.002, () => 0.998, 16), low = shell(() => 0.002, breakAt, 10), high = shell(breakAt, () => 0.998, 8);
    const group = new THREE.Group();
    this.eggs = plan.eggs.map(([x, z, tall, lean], i) => {
      const hold = new THREE.Group();
      hold.position.set(x, plan.nest.floor, z);
      const egg = new THREE.Group();
      egg.rotation.set(THREE.MathUtils.degToRad(-lean * 0.5), i * 2.1, THREE.MathUtils.degToRad(lean));
      egg.scale.setScalar(tall);
      hold.add(egg);
      group.add(hold);
      const last = i === plan.eggs.length - 1;
      if (!last) egg.add(new THREE.Mesh(whole, skin));
      else {
        egg.rotation.y = 0; // its crack is on the side the child sees
        this.cap = new THREE.Group();
        this.cap.add(new THREE.Mesh(high, skin), new THREE.Mesh(high, inside));
        this.line = quiet(new THREE.Mesh(crack(), new THREE.MeshBasicMaterial({ color: '#2c1f12' })));
        this.whole = this.line.geometry.index.count;
        egg.add(new THREE.Mesh(low, skin), new THREE.Mesh(low, inside), this.cap, this.line);
      }
      return { hold, egg, rest: egg.rotation.clone(), late: i * 0.32, last };
    });
    this.el.setObject3D('mesh', group);
  },

  tick() {
    const { hatch, stir, heavy } = this.plan;
    const step = stepNumber(), t = stepSeconds();
    let cracked = 0;
    for (const [from, much] of hatch.cracks) if (step >= from) cracked = much;
    const opening = step === hatch.step ? t - hatch.opens : -1;
    if (step === hatch.step) cracked += (1 - cracked) * smooth((t - hatch.shakes) / (hatch.opens - hatch.shakes));
    this.line.visible = opening < 0;
    this.line.geometry.setDrawRange(0, Math.floor((this.whole * cracked) / 12) * 12);

    for (const egg of this.eggs) {
      // It stirs: three or four little rocks, dying away.
      const age = t - (stir[step] || 999) - egg.late;
      let rock = age > 0 && age < 1.5 ? Math.sin(age * 15) * (1 - age / 1.5) * (egg.last ? 0.16 : 0.07) : 0;
      let up = 0;
      // Something heavy is walking: each of its steps goes through the ground.
      if (step === heavy.step) for (const at of heavy.thumps) { const a = t - at; if (a > 0 && a < 0.5) { rock += Math.sin(a * 34 + egg.late * 5) * (1 - a / 0.5) * 0.05; up += Math.abs(Math.sin(a * 13)) * (1 - a / 0.5) * 0.02; } }
      // The last egg, when its time has come, will not keep still.
      if (egg.last && step === hatch.step && t > hatch.shakes && opening < 0.2) rock += Math.sin(t * 24) * 0.13 * smooth((t - hatch.shakes) / 0.6) * (1 - smooth(opening / 0.2));
      egg.hold.position.y = this.plan.nest.floor + up;
      egg.egg.rotation.set(egg.rest.x + rock * 0.5, egg.rest.y, egg.rest.z + rock);
    }

    // The top comes up, tips over and slides down the side of the egg.
    const o = clamp01(opening / 1.1);
    const lift = smooth(o * 2.2), fall = smooth((o - 0.35) / 0.65);
    this.cap.position.set(-0.66 * fall, 0.1 * lift - 0.62 * fall * fall, 0.2 * fall);
    this.cap.rotation.set(0.3 * fall, 0, 2.5 * fall);
  },

  remove() {
    this.el.getObject3D('mesh').traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- tremor */

AFRAME.registerComponent('tremor', {
  init() {
    const { puddle, heavy } = dinoPlan();
    this.heavy = heavy;
    this.wide = puddle.radius;
    const ring = new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: 6 }, () => {
      const mesh = quiet(new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })));
      mesh.renderOrder = 1;
      return mesh;
    });
    const group = new THREE.Group();
    group.add(...this.rings);
    group.scale.set(puddle.stretch, 1, 1);
    this.el.setObject3D('mesh', group);
  },

  tick() {
    const t = stepNumber() === this.heavy.step ? stepSeconds() : -1;
    // The newest two footfalls, three rings each: a puddle shivers in rings from its rim and its middle.
    const past = this.heavy.thumps.filter((at) => at <= t).slice(-2).reverse();
    this.rings.forEach((ring, i) => {
      const at = past[Math.floor(i / 3)], k = i % 3;
      const u = at === undefined ? 1 : (t - at - k * 0.09) / 0.95;
      if (u <= 0 || u >= 1) { ring.material.opacity = 0; ring.scale.setScalar(0.01); return; }
      const across = this.wide * (0.12 + 0.8 * u) * (1 - k * 0.16);
      ring.scale.set(across, 1, across);
      ring.material.opacity = 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - k * 0.2);
    });
  },

  remove() {
    this.rings[0].geometry.dispose();
    for (const ring of this.rings) ring.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- lavashow */

/** A soft round dot, painted once: a spark seen from far off, and a flake of ash seen near. */
let dotPicture = null;
function paintDot() {
  if (dotPicture) return dotPicture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,255,255,1)'); glow.addColorStop(0.35, 'rgba(255,255,255,0.75)'); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 64, 64);
  dotPicture = new THREE.CanvasTexture(canvas);
  return dotPicture;
}

AFRAME.registerComponent('lavashow', {
  schema: {
    /** Seconds of the step the mountain goes off at, again and again. */
    bursts: { type: 'string', default: '0.2 5.2 10.4' },
    sparks: { type: 'int', default: 150 },
    ash: { type: 'int', default: 150 },
    /** Seconds of the step the first ash reaches the child. */
    settles: { type: 'number', default: 6 },
  },

  init() {
    const { crater } = dinoPlan();
    const { sparks, ash } = this.data;
    this.bursts = this.data.bursts.trim().split(/\s+/).map(Number);
    const random = seeded(17);
    const group = new THREE.Group();

    // The fountain: sparks thrown up out of the mouth and falling on the slopes.
    const hot = new THREE.BufferGeometry();
    hot.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparks * 3), 3).setUsage(THREE.DynamicDrawUsage));
    hot.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sparks * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.sparks = quiet(new THREE.Points(hot, new THREE.PointsMaterial({ map: paintDot(), size: 2.7, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })));
    this.sparks.position.set(crater.x, crater.y, crater.z);
    this.sparks.renderOrder = 3;
    this.thrown = Array.from({ length: sparks }, () => {
      const a = random() * TAU, out = random() ** 0.7 * 11;
      return { vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: 17 + random() * 21, late: random() ** 1.5 * 2.1, hue: random() };
    });

    // The glow over the mouth, as the eye sees fire through smoke.
    this.glow = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: paintDot(), color: '#ff7a2a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })));
    this.glow.position.set(crater.x, crater.y + 5, crater.z);
    this.glow.renderOrder = 2;

    // Ash: grey flakes coming down, slowly, turning as they fall.
    const grey = new THREE.BufferGeometry();
    grey.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ash * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.ash = quiet(new THREE.Points(grey, new THREE.PointsMaterial({ map: paintDot(), color: '#8d8681', size: 0.07, transparent: true, opacity: 0.9, depthWrite: false })));
    this.ash.renderOrder = 4;
    this.flakes = Array.from({ length: ash }, () => {
      const a = random() * TAU, r = 1.6 + random() * 8;
      return { x: Math.sin(a) * r, z: -Math.abs(Math.cos(a)) * r - 0.6, p: random() * TAU, q: 0.38 + random() * 0.3, late: random() * 8 };
    });
    group.add(this.sparks, this.glow, this.ash);
    this.el.setObject3D('mesh', group);
    this.tint = new THREE.Color();
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const t = stepSeconds(), G = 11;
    const place = this.sparks.geometry.attributes.position, colour = this.sparks.geometry.attributes.color;
    let last = -99;
    for (const at of this.bursts) if (t >= at) last = at;
    const since = t - last;
    this.thrown.forEach((s, i) => {
      const age = since - s.late, air = (2 * s.vy) / G + 0.7;
      if (age < 0 || age > air) { place.setXYZ(i, 0, -8, 0); colour.setXYZ(i, 0, 0, 0); return; }
      place.setXYZ(i, s.vx * age, s.vy * age - (G * age * age) / 2, s.vz * age);
      // White-hot as it leaves, orange, and red before it goes out.
      const u = age / air;
      this.tint.setHSL(0.02 + 0.09 * (1 - u) * (0.5 + s.hue * 0.5), 1, 0.35 + 0.4 * (1 - u) ** 2).multiplyScalar(1 - u ** 3);
      colour.setXYZ(i, this.tint.r, this.tint.g, this.tint.b);
    });
    place.needsUpdate = true;
    colour.needsUpdate = true;
    const beat = smooth(since / 0.4) * Math.exp(-Math.max(0, since - 0.4) / 1.9);
    this.glow.material.opacity = 0.3 + 0.6 * beat;
    this.glow.scale.setScalar(34 + 30 * beat);

    const ash = this.ash.geometry.attributes.position, HIGH = 6.5;
    this.flakes.forEach((f, i) => {
      const age = t - this.data.settles - f.late;
      // Not there yet: high over the view, where it comes from.
      const fallen = age < 0 ? 0 : (age * f.q) % (HIGH + 0.4);
      const y = Math.max(0.03, HIGH - fallen);
      ash.setXYZ(i, f.x + Math.sin(age * 0.9 + f.p) * 0.35, age < 0 ? 40 : y, f.z + Math.cos(age * 0.7 + f.p) * 0.28);
    });
    ash.needsUpdate = true;
  },

  remove() {
    for (const one of [this.sparks, this.glow, this.ash]) { if (!one.isSprite) one.geometry.dispose(); one.material.dispose(); }
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- feathers */

/** One feather, a hand long, painted: a pale quill and a soft dark vane with a blue shine. */
let featherPicture = null;
function paintFeather() {
  if (featherPicture) return featherPicture;
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const vane = ctx.createLinearGradient(0, 0, 64, 192);
  vane.addColorStop(0, '#3f8f95'); vane.addColorStop(0.5, '#1f4f5c'); vane.addColorStop(1, '#86a7a3');
  ctx.fillStyle = vane;
  ctx.beginPath(); ctx.moveTo(32, 4); ctx.bezierCurveTo(66, 40, 60, 120, 34, 160); ctx.bezierCurveTo(4, 120, 0, 40, 32, 4); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineWidth = 2.5;
  for (const [x, y, s] of [[56, 70, -1], [58, 104, -1], [8, 60, 1], [7, 96, 1], [14, 130, 1]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s * 18, y + 16); ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = '#e8e2cf'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(33, 12); ctx.quadraticCurveTo(30, 100, 34, 188); ctx.stroke();
  featherPicture = new THREE.CanvasTexture(canvas);
  featherPicture.colorSpace = THREE.SRGBColorSpace;
  return featherPicture;
}

AFRAME.registerComponent('feathers', {
  schema: {
    count: { type: 'int', default: 12 },
    /** Where they come loose: the line from one "x y z" to another, and the seconds it is run along in. */
    from: { type: 'vec3' }, to: { type: 'vec3' },
    during: { type: 'string', default: '0 1' },
    seed: { type: 'int', default: 3 },
  },

  init() {
    const { count, seed } = this.data;
    const random = seeded(seed);
    this.mesh = quiet(new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.33), new THREE.MeshStandardMaterial({ map: paintFeather(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7 }), count));
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    [this.begin, this.end] = this.data.during.split(/\s+/).map(Number);
    this.each = Array.from({ length: count }, (_, i) => ({ u: (i + random()) / count, x: (random() - 0.5) * 0.5, z: (random() - 0.5) * 0.5, up: 0.7 + random() * 0.9, p: random() * TAU, q: 0.24 + random() * 0.16, s: 0.75 + random() * 0.6 }));
    this.el.setObject3D('mesh', this.mesh);
    this.m = new THREE.Matrix4(); this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.e = new THREE.Euler();
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const { from, to } = this.data, t = stepSeconds();
    this.each.forEach((f, i) => {
      const age = t - (this.begin + (this.end - this.begin) * f.u);
      // Falling from side to side, as a feather does, and then lying on the grass.
      const down = Math.max(0.03, f.up + 0.25 * Math.min(1, age * 2) - Math.max(0, age - 0.4) * f.q);
      const lying = down <= 0.031;
      const swing = lying ? 0 : Math.sin(age * 2.1 + f.p);
      this.p.set(from.x + (to.x - from.x) * f.u + f.x + swing * 0.22, down, from.z + (to.z - from.z) * f.u + f.z);
      this.e.set(lying ? -Math.PI / 2 : -1.1 + swing * 0.5, f.p, lying ? 0 : swing * 0.8);
      this.mesh.setMatrixAt(i, this.m.compose(this.p, this.q.setFromEuler(this.e), this.s.setScalar(age > 0 ? f.s : 0.0001)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  },

  remove() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------------------- fossil */

/** One bone between two places: a shaft with a knob at each end. */
function bone(parts, a, b, r, knob = 1.7) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), along = to.clone().sub(from), long = along.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize());
  const shaft = new THREE.CylinderGeometry(r * 0.8, r, long, 8, 4);
  const p = shaft.getAttribute('position');
  // Waisted in the middle, as a leg bone is.
  for (let i = 0; i < p.count; i += 1) { const u = p.getY(i) / long + 0.5, w = 0.78 + 0.9 * (u - 0.5) ** 2 * 1.6; p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); }
  parts.push(shaft.applyMatrix4(new THREE.Matrix4().compose(from.clone().lerp(to, 0.5), turn, new THREE.Vector3(1, 1, 1))));
  if (knob) for (const end of [from, to]) parts.push(new THREE.SphereGeometry(r * knob, 8, 6).scale(1, 0.8, 1).translate(end.x, end.y, end.z));
}

/** Many shapes as one, with nothing but places and normals. */
function merged(parts) {
  const position = [], normal = [];
  for (const part of parts) {
    const g = part.index ? part.toNonIndexed() : part;
    position.push(...g.getAttribute('position').array);
    normal.push(...g.getAttribute('normal').array);
    part.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  return geometry;
}

/**
 * The skeleton as it lies in the ground, seen from the child's side: on its
 * left flank, its back to the right, its skull to the left. The skull is the
 * real Triceratops' own head, taken from its model and drawn in bone, so the
 * three horns a child met eight steps ago are there to be known again. The
 * rest is laid out by hand.
 */
function skeleton() {
  const parts = [], line = new THREE.CatmullRomCurve3([[-1.35, 0.1, -0.1], [-0.7, 0.14, -0.28], [0.1, 0.17, -0.34], [0.9, 0.15, -0.2], [1.6, 0.11, 0.06], [2.3, 0.08, 0.3], [3.0, 0.05, 0.36]].map((p) => new THREE.Vector3(...p)));
  // The backbone: a block for each joint, smaller and smaller along the tail.
  for (let i = 0; i <= 30; i += 1) {
    const u = i / 30, at = line.getPoint(u), r = 0.085 * (1 - 0.72 * Math.max(0, u - 0.35) / 0.65);
    parts.push(new THREE.CylinderGeometry(r, r, r * 0.95, 8).rotateZ(Math.PI / 2).rotateY(-Math.atan2(line.getTangent(u).z, line.getTangent(u).x)).translate(at.x, at.y, at.z));
    if (u < 0.75) parts.push(new THREE.ConeGeometry(r * 0.42, r * 2.2, 5).rotateX(-1.2).translate(at.x, at.y + r * 0.5, at.z - r * 1.3));
  }
  // The ribs: bent bones from the backbone down towards the child, lying over one another.
  for (let i = 0; i < 9; i += 1) {
    const u = 0.1 + i * 0.046, at = line.getPoint(u), long = 0.72 * Math.sin(Math.PI * (0.28 + i * 0.07));
    const rib = new THREE.QuadraticBezierCurve3(at.clone(), new THREE.Vector3(at.x + 0.1, at.y + 0.2, at.z + long * 0.6), new THREE.Vector3(at.x + 0.2, 0.05, at.z + long * 1.25));
    parts.push(new THREE.TubeGeometry(rib, 10, 0.03, 6));
  }
  // The shoulder blade and a front leg, the hip and a back leg, and the small bones of the feet.
  parts.push(new THREE.SphereGeometry(0.2, 10, 6).scale(0.62, 0.22, 1.35).translate(-0.72, 0.15, 0.1));
  bone(parts, [-0.8, 0.13, 0.3], [-1.02, 0.11, 0.78], 0.062); bone(parts, [-1.02, 0.1, 0.84], [-0.72, 0.09, 1.22], 0.045);
  parts.push(new THREE.SphereGeometry(0.22, 10, 6).scale(1.25, 0.24, 0.85).translate(0.92, 0.15, 0));
  bone(parts, [0.92, 0.14, 0.14], [0.58, 0.12, 0.72], 0.075); bone(parts, [0.6, 0.11, 0.8], [1.0, 0.09, 1.25], 0.055);
  for (const [x, z] of [[-0.66, 1.3], [1.06, 1.34]]) for (let k = 0; k < 3; k += 1) bone(parts, [x + k * 0.075 - 0.07, 0.07, z], [x + k * 0.1 - 0.08, 0.06, z + 0.17], 0.02, 1.4);
  return merged(parts);
}

/** The head of the Triceratops model, cut off at the neck by whichever bones move it. In its own metres, its middle at 0, its nose to +z. */
function skullFrom(model) {
  let skin = null;
  model.updateMatrixWorld(true);
  model.traverse((o) => { if (o.isSkinnedMesh) skin ??= o; });
  const heads = new Set();
  skin.skeleton.bones.forEach((b, i) => { if (/^(Bone003|Bone004|head|jaw)/i.test(b.name.replace(/[._]/g, ''))) heads.add(i); });
  const g = skin.geometry, index = g.index, joints = g.getAttribute('skinIndex'), weights = g.getAttribute('skinWeight'), v = new THREE.Vector3();
  const isHead = (i) => { let w = 0; for (let k = 0; k < 4; k += 1) if (heads.has(joints.getComponent(i, k))) w += weights.getComponent(i, k); return w > 0.5; };
  const count = index ? index.count : g.getAttribute('position').count, position = [];
  for (let n = 0; n < count; n += 3) {
    const tri = [0, 1, 2].map((k) => (index ? index.getX(n + k) : n + k));
    if (!tri.every(isHead)) continue;
    for (const i of tri) { skin.getVertexPosition(i, v); skin.localToWorld(v); position.push(v.x, v.y, v.z); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.computeBoundingBox();
  const mid = geometry.boundingBox.getCenter(new THREE.Vector3());
  geometry.translate(-mid.x, -mid.y, -mid.z);
  geometry.computeVertexNormals();
  return geometry;
}

AFRAME.registerComponent('fossil', {
  schema: {
    /** Seconds of the step the brushing begins at and is done by. At the beginning the top of the skull is already out. */
    from: { type: 'number', default: 0.6 },
    to: { type: 'number', default: 5 },
  },

  init() {
    this.material = new THREE.MeshStandardMaterial({ color: '#e6d7b4', roughness: 0.85, metalness: 0 });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(skeleton(), this.material));

    // The ground of the dig: bare dark earth in a shallow square, and the loose earth that is brushed off it.
    const loader = new THREE.TextureLoader();
    const earth = (repeat) => { const map = loader.load('assets/textures/earth_color.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(repeat, repeat * 0.62); return map; };
    this.maps = [earth(2.2), earth(3.1)];
    const bed = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(3.6, 1, 2.1), new THREE.MeshStandardMaterial({ map: this.maps[0], color: '#a98c66', roughness: 1 }));
    bed.position.set(0.4, 0.028, 0.35);
    bed.userData.castShadow = false;
    const SEG = 44, loose = new THREE.PlaneGeometry(7.4, 4.5, SEG, 28).rotateX(-Math.PI / 2);
    const p = loose.getAttribute('position'), random = seeded(19);
    const lumps = Array.from({ length: 9 }, () => ({ x: 1 + random() * 4, z: 1 + random() * 4, p: random() * TAU }));
    for (let i = 0; i < p.count; i += 1) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x / 3.6, z / 2.1);
      let h = 0;
      for (const l of lumps) h += Math.sin(x * l.x + l.p) * Math.cos(z * l.z + l.p);
      p.setY(i, r > 1 ? -0.1 : (1 - r ** 4) * (0.33 + h * 0.018) - 0.03);
    }
    loose.computeVertexNormals();
    this.uniforms = { uSwept: { value: 0 } };
    this.cover = new THREE.MeshStandardMaterial({ map: this.maps[1], color: '#c2a57c', roughness: 1 });
    this.cover.onBeforeCompile = (shader) => {
      shader.uniforms.uSwept = this.uniforms.uSwept;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uSwept;')
        // Where it is being brushed away the earth also sinks, so its edge lies down and is not a cut.
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; transformed.y -= 0.36 * smoothstep(-0.9, 0.25, uSwept - position.x - 0.25 * sin(position.z * 3.0));');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uSwept;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float edge = uSwept - vAt.x - 0.25 * sin(vAt.z * 3.0) + 0.12 * sin(vAt.x * 17.0 + vAt.z * 11.0);
          if (edge > 0.15) discard;`);
    };
    const over = new THREE.Mesh(loose, this.cover);
    over.position.set(0.4, 0.02, 0.35);
    over.userData.castShadow = false;
    group.add(bed, over);
    this.el.setObject3D('mesh', group);

    const gltf = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) gltf.setDRACOLoader(draco);
    Promise.resolve(this.el.sceneEl.systems['gltf-model']?.getMeshoptDecoder?.()).then((m) => {
      if (m) gltf.setMeshoptDecoder(m);
      gltf.load('assets/models/realtriceratops.glb', (found) => {
        if (this.gone) return;
        const skull = new THREE.Mesh(skullFrom(found.scene), this.material);
        // Lying a little on its side, its nose towards the child and to the left, its three horns up.
        skull.scale.setScalar(0.62);
        skull.position.set(-1.95, 0.34, 0.2);
        skull.rotation.set(-0.35, -0.62, 0.42, 'YXZ');
        group.add(skull);
      });
    });
  },

  tick() {
    if (!this.el.object3D.visible) return;
    const { from, to } = this.data;
    // From the skull's end to the tip of the tail, in long strokes with a rest between.
    const u = clamp01((stepSeconds() - from) / (to - from)), STROKES = 5;
    const k = Math.min(STROKES - 1, Math.floor(u * STROKES)), eased = (k + smooth((u * STROKES - k) / 0.72)) / STROKES;
    this.uniforms.uSwept.value = -1.95 + eased * 6.2;
  },

  remove() {
    this.gone = true;
    this.el.getObject3D('mesh').traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    for (const map of this.maps) map.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ----------------------------------------------------------------- holdlegs */

/**
 * An animal that walks on planted feet (behaviours/legwalk.js) breathes and
 * sways by its own clock. When the teacher pauses, the lesson's clock stops its
 * body where it is (behaviours/perform.js), and this stops the rest of it.
 */
AFRAME.registerComponent('holdlegs', {
  init() {
    this.stage = document.querySelector('#stage');
    this.onPause = (event) => {
      for (const el of this.stage.querySelectorAll('[legwalk]')) {
        const walk = el.components.legwalk;
        if (event.detail?.paused) walk?.pause(); else walk?.play();
      }
    };
    this.stage?.addEventListener('lesson-pause', this.onPause);
  },
  remove() { this.stage?.removeEventListener('lesson-pause', this.onPause); },
});

/* ----------------------------------------------------------------- roperail */

/**
 * The rail between the child and the park: short posts with a rope slung from
 * one to the next. It says "you are on this side", and it is low and thin
 * enough to look over and under: a plank fence hid everything on the ground
 * for ten metres behind it.
 */
AFRAME.registerComponent('roperail', {
  schema: {
    /** Metres from end to end, how far apart the posts stand, and how tall they are. */
    length: { type: 'number', default: 16 },
    gap: { type: 'number', default: 2 },
    height: { type: 'number', default: 0.62 },
    /** How far the two ends come round towards the child, in metres. */
    bow: { type: 'number', default: 1.4 },
    wood: { type: 'color', default: '#7a5a3a' },
    rope: { type: 'color', default: '#c9ad7a' },
  },

  init() {
    const { length, gap, height, bow, wood, rope } = this.data;
    const random = seeded(4), posts = Math.round(length / gap);
    const at = (i) => { const u = (i / posts) * 2 - 1; return new THREE.Vector3((u * length) / 2, 0, bow * u * u); };
    const stands = [], lines = [];
    for (let i = 0; i <= posts; i += 1) {
      const p = at(i), tall = height * (0.94 + random() * 0.12);
      stands.push(new THREE.CylinderGeometry(0.062, 0.075, tall, 9).translate(0, tall / 2, 0).rotateZ((random() - 0.5) * 0.07).translate(p.x, 0, p.z));
      stands.push(new THREE.SphereGeometry(0.064, 9, 5).scale(1, 0.45, 1).translate(p.x, tall, p.z));
      if (i === posts) continue;
      const q = at(i + 1);
      for (const [high, sag] of [[0.84, 0.11], [0.45, 0.08]]) {
        const from = p.clone().setY(height * high), to = q.clone().setY(height * high), mid = from.clone().lerp(to, 0.5); mid.y -= sag;
        lines.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, mid, to), 8, 0.017, 6));
      }
    }
    const group = new THREE.Group();
    group.add(new THREE.Mesh(merged(stands), new THREE.MeshStandardMaterial({ color: wood, roughness: 0.95 })), new THREE.Mesh(merged(lines), new THREE.MeshStandardMaterial({ color: rope, roughness: 1 })));
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.el.getObject3D('mesh').traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    this.el.removeObject3D('mesh');
  },
});
