/**
 * The things the three Hindi poems need that no model gives: written for
 * tools/build/kavitamachhli.js, kavitachanda.js and kavitahathi.js.
 *
 *   pondsurface  the underside of a pond's surface, rippling, seen from the
 *                pond floor; rings spread on it where something breaks it
 *   kavitahand   a child's hand and forearm, cupped, that comes down into the
 *                water (moved by its lesson object's `perform` path)
 *   mamamoon     चंदा मामा: a big full moon low over the roofs, with a soft
 *                kind face, glowing
 *   snackplate   a steel thali of puas (पुए) or of halwa and puris, which can
 *                be eaten one piece at a time
 *   pyali        a little clay cup (प्याली) that can fall and break
 *   chandalife   the mother and Munna sitting on their mat in the courtyard,
 *                and what they do on each step of the moon poem
 *   jhool        the elephant's festive cloth and forehead piece, put on the
 *                elephant object it names (so it walks wherever it walks)
 *
 * Everything moves on the step's own clock (lesson-seconds.js): every
 * headset shows the same moment, and Pause holds it.
 */

import { stepNumber, stepSeconds, lessonSeconds } from './lesson-seconds.js';
import { clap, lookAt, reach, sit, stand, strike, usher, wave } from './people-moves.js';
import { AT, grasp } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { paintMoon } from './nightfall.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** Showing: the object and everything it hangs from. */
function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}

/** One mesh of plain colours. */
function solid(parts, shadow = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = shadow;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/* ------------------------------------------------------------ the pond -- */

AFRAME.registerComponent('pondsurface', {
  schema: {
    /** Half the width of the sheet, in metres. */
    radius: { type: 'number', default: 14 },
    color: { type: 'color', default: '#cdeee0' },
    opacity: { type: 'number', default: 0.62 },
    /** Where the surface is broken, and when: "t x z; t x z" (step seconds, metres on the land). */
    rings: { type: 'string', default: '' },
    /** How many lily pads float on it, seen from below as dark leaves with a notch. */
    pads: { type: 'int', default: 0 },
  },

  init() {
    const { radius, color, opacity } = this.data;
    const N = 44;
    this.geometry = new THREE.PlaneGeometry(radius * 2, radius * 2, N, N);
    this.geometry.rotateX(Math.PI / 2); // face down, at the pond floor
    this.rest = Float32Array.from(this.geometry.getAttribute('position').array);
    const sheet = new THREE.Mesh(this.geometry, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false,
    }));
    sheet.renderOrder = 2;
    sheet.userData.castShadow = false;
    this.el.setObject3D('mesh', sheet);

    // The bright window of sky straight overhead, a little to the sun's side.
    const glow = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.35, 40), new THREE.MeshBasicMaterial({
      color: '#f6fff8', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false,
    }));
    glow.rotation.x = Math.PI / 2;
    glow.position.set(-1.5, -0.01, -2);
    glow.renderOrder = 3;
    this.el.setObject3D('glow', glow);

    // Lily pads: from under the water, dark round leaves against the bright surface.
    if (this.data.pads) {
      let seed = 7;
      const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      const parts = [];
      for (let i = 0; i < this.data.pads; i += 1) {
        const a = random() * Math.PI * 2, d = 2.2 + random() * (radius * 0.45);
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        // Not right over the words and the fish, in front.
        if (z < -1 && z > -7 && Math.abs(x) < 2) continue;
        const r = 0.28 + random() * 0.3;
        parts.push({ geometry: new THREE.CircleGeometry(r, 20, 0.25, Math.PI * 2 - 0.5), matrix: place(x, -0.03, z, { rx: Math.PI / 2, rz: random() * 6 }), color: random() > 0.5 ? '#2c5428' : '#3a6a30' });
      }
      if (parts.length) {
        const pads = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false }));
        pads.renderOrder = 3;
        pads.userData.castShadow = false;
        this.el.setObject3D('pads', pads);
      }
    }

    this.rings = this.data.rings.split(';').map((s) => s.trim()).filter(Boolean).map((s) => s.split(/\s+/).map(Number));
    this.ringMeshes = this.rings.map(() => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({
        color: '#ffffff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
      }));
      ring.rotation.x = Math.PI / 2;
      ring.renderOrder = 4;
      this.el.object3D.add(ring);
      return ring;
    });
  },

  tick() {
    if (!showing(this.el)) return;
    const t = lessonSeconds();
    const p = this.geometry.getAttribute('position');
    const r = this.rest;
    for (let i = 0; i < p.count; i += 1) {
      const x = r[i * 3], z = r[i * 3 + 2];
      p.setY(i, 0.05 * Math.sin(x * 0.9 + t * 1.3) * Math.cos(z * 0.7 - t * 0.9) + 0.03 * Math.sin((x + z) * 1.7 + t * 2.1));
    }
    p.needsUpdate = true;

    const s = stepSeconds();
    const here = this.el.object3D.position;
    this.rings.forEach(([at, x, z], i) => {
      const ring = this.ringMeshes[i];
      const k = (s - at) / 1.8;
      ring.visible = k >= 0 && k <= 1;
      if (!ring.visible) return;
      ring.position.set(x - here.x, -0.02, z - here.z);
      ring.scale.setScalar(0.15 + 1.1 * k);
      ring.material.opacity = 0.75 * (1 - k);
    });
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.el.removeObject3D('glow');
    this.el.removeObject3D('pads');
    this.ringMeshes.forEach((ring) => this.el.object3D.remove(ring));
  },
});

/* ------------------------------------------------------------ the hand -- */

/**
 * A child's right hand, cupped, palm up, the fingers pointing along −z and
 * the forearm rising up and back (+y, +z) out of the water. The entity's
 * own place is the middle of the palm.
 */
AFRAME.registerComponent('kavitahand', {
  schema: { skin: { type: 'color', default: '#c98d64' }, sleeve: { type: 'color', default: '#e84a3c' } },

  init() {
    const { skin, sleeve } = this.data;
    const parts = [];
    // The palm: a flattened, slightly hollow ball.
    parts.push({ geometry: new THREE.SphereGeometry(0.05, 16, 10), matrix: place(0, 0, 0, { sx: 1.15, sy: 0.42, sz: 1.25 }), color: skin });
    // Four fingers, curled up a little at their tips to make a cup.
    [-0.033, -0.011, 0.011, 0.033].forEach((x, i) => {
      const long = [0.05, 0.058, 0.055, 0.045][i];
      parts.push({ geometry: new THREE.CapsuleGeometry(0.0105, long, 4, 8), matrix: place(x, 0.008, -0.075 - long / 2, { rx: Math.PI / 2 - 0.35 }), color: skin });
    });
    // The thumb, along the +x side.
    parts.push({ geometry: new THREE.CapsuleGeometry(0.012, 0.04, 4, 8), matrix: place(0.062, 0.012, -0.02, { rz: -0.6, rx: Math.PI / 2 - 0.2 }), color: skin });
    // The forearm, up and back out of the water, and a red sleeve on it.
    const arm = new THREE.CapsuleGeometry(0.03, 0.42, 4, 10);
    parts.push({ geometry: arm, matrix: place(0, 0.17, 0.2, { rx: 0.7 }), color: skin });
    parts.push({ geometry: new THREE.CylinderGeometry(0.042, 0.042, 0.3, 14), matrix: place(0, 0.44, 0.52, { rx: 0.7 }), color: sleeve });
    this.el.setObject3D('mesh', solid(parts, false));
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------------ the moon -- */

let moonFace = null;
/** The moon of nightfall.js, given a soft kind face: closed happy eyes, rosy cheeks, a smile. */
function paintMoonFace() {
  if (moonFace) return moonFace;
  const base = paintMoon().image;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = base.width;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(base, 0, 0);
  const mid = base.width / 2;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(120,104,84,0.75)';
  ctx.lineWidth = 4.5;
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(mid + s * 30, mid - 8, 12, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.fillStyle = 'rgba(244,150,140,0.35)';
    ctx.beginPath(); ctx.ellipse(mid + s * 44, mid + 16, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(mid, mid + 14, 26, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
  moonFace = new THREE.CanvasTexture(canvas);
  moonFace.colorSpace = THREE.SRGBColorSpace;
  return moonFace;
}

AFRAME.registerComponent('mamamoon', {
  schema: {
    /** How wide the moon's face is, in metres (the picture is a little wider, for its halo). */
    size: { type: 'number', default: 9 },
    face: { type: 'boolean', default: true },
    /** How much it swells and glows, gently, while shown: 0 is still. */
    pulse: { type: 'number', default: 0.04 },
    /** Seconds into the step at which it rises up into place from `rise` metres lower. */
    rise: { type: 'number', default: 0 },
  },

  init() {
    const map = this.data.face ? paintMoonFace() : paintMoon();
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    this.sprite.renderOrder = -5;
    this.sprite.userData.castShadow = false;
    this.el.setObject3D('mesh', this.sprite);
  },

  tick() {
    if (!showing(this.el)) return;
    const { size, pulse, rise } = this.data;
    const t = stepSeconds();
    const whole = (size * 512) / 184;
    this.sprite.scale.setScalar(whole * (1 + pulse * Math.sin(t * 1.6)));
    this.sprite.position.y = rise ? -rise * (1 - smooth(t / 4)) : 0;
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ------------------------------------------------------- food and cups -- */

/**
 * A steel thali with food on it. `kind` pua: five golden puas, a little
 * sugar on top; halwapuri: four puffed puris and a katori of halwa. From
 * `eatFrom` seconds into the step, one piece goes every `eatEvery` seconds.
 */
AFRAME.registerComponent('snackplate', {
  schema: {
    kind: { type: 'string', default: 'pua' },
    eatFrom: { type: 'number', default: -1 },
    eatEvery: { type: 'number', default: 1.2 },
    steam: { type: 'boolean', default: true },
  },

  init() {
    const { kind } = this.data;
    const root = new THREE.Group();
    root.add(solid([
      { geometry: new THREE.CylinderGeometry(0.19, 0.17, 0.014, 40), matrix: place(0, 0.007, 0), color: '#c9ccd0', shade: [0.85, 1.1] },
      { geometry: new THREE.TorusGeometry(0.185, 0.008, 6, 40), matrix: place(0, 0.016, 0, { rx: Math.PI / 2 }), color: '#dfe2e6' },
    ]));
    this.pieces = [];
    const piece = (parts, x, z) => {
      const mesh = solid(parts);
      mesh.position.set(x, 0, z);
      root.add(mesh);
      this.pieces.push(mesh);
    };
    if (kind === 'halwapuri') {
      // The katori of halwa at the back, the puris round the front.
      root.add(solid([
        { geometry: new THREE.CylinderGeometry(0.065, 0.05, 0.045, 24), matrix: place(-0.06, 0.036, -0.07), color: '#c9ccd0' },
        { geometry: new THREE.SphereGeometry(0.06, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), matrix: place(-0.06, 0.05, -0.07, { sy: 0.45 }), color: '#c56d22', lumpy: 0.12 },
      ]));
      [[0.07, -0.06], [0.09, 0.05], [-0.02, 0.09], [-0.1, 0.04]].forEach(([x, z]) => piece([
        { geometry: new THREE.SphereGeometry(0.06, 16, 8), matrix: place(0, 0.028, 0, { sy: 0.38 }), color: '#e0ad55', shade: [0.8, 1.1], lumpy: 0.06 },
      ], x, z));
    } else {
      [[0, 0], [0.09, 0.05], [-0.09, 0.05], [0.06, -0.09], [-0.06, -0.09]].forEach(([x, z]) => piece([
        { geometry: new THREE.SphereGeometry(0.05, 16, 8), matrix: place(0, 0.026, 0, { sy: 0.42 }), color: '#b8721f', shade: [0.7, 1.05], lumpy: 0.08 },
        { geometry: new THREE.SphereGeometry(0.03, 10, 6), matrix: place(0, 0.044, 0, { sy: 0.2 }), color: '#f3e6c4', lumpy: 0.3 },
      ], x, z));
    }
    // A wisp of steam: three soft puffs that rise and fade.
    this.puffs = [];
    if (this.data.steam) {
      for (let i = 0; i < 3; i += 1) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
        puff.userData.castShadow = false;
        root.add(puff);
        this.puffs.push(puff);
      }
    }
    this.el.setObject3D('mesh', root);
  },

  tick() {
    if (!showing(this.el)) return;
    const t = stepSeconds();
    const { eatFrom, eatEvery } = this.data;
    this.pieces.forEach((mesh, i) => {
      if (eatFrom < 0) { mesh.visible = true; mesh.scale.setScalar(1); return; }
      const k = (t - (eatFrom + i * eatEvery)) / 0.35;
      mesh.visible = k < 1;
      mesh.scale.setScalar(1 - smooth(k) * 0.9);
      mesh.position.y = 0.08 * smooth(k);
    });
    this.puffs.forEach((puff, i) => {
      const k = ((t * 0.45 + i / 3) % 1);
      puff.position.set(0.03 * Math.sin(t + i * 2), 0.06 + 0.3 * k, 0.02 * Math.cos(t * 0.8 + i));
      puff.scale.setScalar(0.6 + 1.4 * k);
      puff.material.opacity = 0.32 * Math.sin(Math.PI * k);
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/** A kulhad's outline, turned round its middle. */
function cupShape(h, r) {
  return [
    new THREE.Vector2(0, 0), new THREE.Vector2(r * 0.62, 0), new THREE.Vector2(r * 0.66, h * 0.08),
    new THREE.Vector2(r * 0.86, h * 0.6), new THREE.Vector2(r, h), new THREE.Vector2(r * 0.9, h), new THREE.Vector2(r * 0.76, h * 0.62),
    new THREE.Vector2(r * 0.56, h * 0.1), new THREE.Vector2(0, h * 0.1),
  ];
}

/**
 * A little clay cup. With `breakAt` it falls `drop` metres at that second,
 * and breaks on the floor into six pieces that skid apart and lie there.
 */
AFRAME.registerComponent('pyali', {
  schema: {
    breakAt: { type: 'number', default: -1 },
    drop: { type: 'number', default: 0.35 },
    milk: { type: 'boolean', default: false },
    size: { type: 'number', default: 1 },
  },

  init() {
    const { size, milk } = this.data;
    const h = 0.085 * size, r = 0.05 * size;
    const parts = [{ geometry: new THREE.LatheGeometry(cupShape(h, r), 24), color: '#b5603a', shade: [0.75, 1.05] }];
    if (milk) parts.push({ geometry: new THREE.CircleGeometry(r * 0.86, 24), matrix: place(0, h * 0.9, 0, { rx: -Math.PI / 2 }), color: '#fbf6ea' });
    this.cup = solid(parts);
    const root = new THREE.Group();
    root.add(this.cup);
    // The pieces: curved bits of the same clay.
    this.shards = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const shard = solid([{ geometry: new THREE.CylinderGeometry(r * 0.9, r * 0.8, h * 0.55, 6, 1, true, a, Math.PI / 3.2), color: '#a85532' }]);
      shard.visible = false;
      shard.userData.angle = a + 0.4;
      root.add(shard);
      this.shards.push(shard);
    }
    this.el.setObject3D('mesh', root);
  },

  tick() {
    if (!showing(this.el)) return;
    const { breakAt, drop } = this.data;
    const t = stepSeconds();
    if (breakAt < 0 || t < breakAt) {
      this.cup.visible = true; this.cup.position.set(0, 0, 0); this.cup.rotation.set(0, 0, 0);
      this.shards.forEach((s) => { s.visible = false; });
      return;
    }
    const fall = (t - breakAt) / 0.42;
    if (fall < 1) {
      this.cup.visible = true;
      this.cup.position.y = -drop * fall * fall;
      this.cup.rotation.z = 1.4 * fall;
      this.shards.forEach((s) => { s.visible = false; });
      return;
    }
    this.cup.visible = false;
    const k = smooth((t - breakAt - 0.42) / 0.5);
    this.shards.forEach((s, i) => {
      s.visible = true;
      const a = s.userData.angle;
      const out = 0.05 + 0.09 * k * (0.7 + 0.3 * Math.sin(i * 2.3));
      s.position.set(Math.cos(a) * out, -drop + 0.012 + 0.04 * Math.sin(Math.PI * k), Math.sin(a) * out);
      s.rotation.set(Math.PI / 2 * k * (i % 2 ? 1 : -1), a, 0.3 * i);
    });
  },

  remove() { this.el.removeObject3D('mesh'); },
});

/* ---------------------------------------------- the mother and Munna -- */

/**
 * The mother and Munna on their mat. `acts` is what they do on each step, in
 * step order (the names below). `moon` is where the moon hangs, on the land,
 * so heads turn up to it.
 */
AFRAME.registerComponent('chandalife', {
  schema: {
    acts: { type: 'string', default: '' },
    moon: { type: 'vec3', default: { x: 14, y: 22, z: -40 } },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('people', this.root);
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    fetchModels(this.el.sceneEl, ['woman', 'boy']).then((models) => {
      if (this.left) return;
      this.mother = person(models, { kind: 'woman', height: 1.56, tone: 1, own: { top: '#c2264b', bottom: '#e9a92b' } }, true);
      this.munna = person(models, { kind: 'boy', height: 1.0, tone: 1, own: { top: '#f2c230', bottom: '#2f6db5' } }, true);
      // The mother on the left of the mat, Munna on the right, each half turned to the other and half to the child.
      this.mother.mesh.position.set(-0.62, 0, 0);
      this.munna.mesh.position.set(0.58, 0, 0.1);
      this.root.add(this.mother.mesh, this.munna.mesh);
    });
  },

  /** Turn a head to a place on the land. */
  look(figure, x, y, z, much = 1) {
    const m = figure.mesh, here = this.el.object3D.position;
    const dx = x - here.x - m.position.x, dz = z - here.z - m.position.z, f = m.rotation.y;
    lookAt(figure.pose, dx * Math.cos(f) - dz * Math.sin(f), dx * Math.sin(f) + dz * Math.cos(f), y - 0.9, much);
  },

  /** A hand put somewhere in front of the chest (chest's own directions). */
  hand(figure, s, x, y, z, much = 1) {
    const { h } = figure.size;
    graspHand(figure, s, x * h, y * h, z * h, much);
  },

  tick() {
    if (!this.mother || !this.munna || !showing(this.el)) return;
    const act = this.acts[Math.max(0, stepNumber() - 1)] ?? 'hello';
    const t = stepSeconds(), T = lessonSeconds();
    const { mother, munna } = this;
    const moon = this.data.moon;
    const child = { x: 0, y: 1.1, z: 2.6 };

    mother.mesh.rotation.y = 0.75;
    munna.mesh.rotation.y = -0.75;
    sit(mother, mother.pose, T, 1);
    sit(munna, munna.pose, T, 2);

    const M = mother.pose, B = munna.pose;
    switch (act) {
      case 'hello':
        this.look(mother, child.x, child.y, child.z); this.look(munna, child.x, child.y, child.z);
        wave(munna, B, T, during(t, 0.6, 99)); wave(mother, M, T + 0.4, during(t, 1.2, 99), -1);
        break;
      case 'moon':
        this.look(mother, moon.x, moon.y, moon.z); this.look(munna, moon.x, moon.y, moon.z);
        reach(munna, B, T, during(t, 0.8, 99));
        break;
      case 'pua':
        this.look(mother, 0, 0, 0.5); this.look(munna, 0, 0, 0.5);
        this.hand(mother, 1, 0.05, -0.06, 0.2, during(t, 0.4, 99));
        break;
      case 'thali':
        this.look(mother, moon.x, moon.y, moon.z, smooth(t / 1.5)); this.look(munna, moon.x, moon.y, moon.z, smooth(t / 1.5));
        reach(mother, M, T, during(t, 0.5, 2.8), 1);
        break;
      case 'cup':
        this.look(munna, 0.58, 0.55, 0.45); this.look(mother, 0.58, 0.6, 0.3);
        clap(munna, B, 0, during(t, 0.3, 99), 0);
        break;
      case 'break': {
        this.look(munna, 0.62, 0, 0.5); this.look(mother, 0.62, 0, 0.5);
        const jump = during(t, 0.9, 2.2, 0.15);
        clap(munna, B, 0, during(t, 0, 0.95, 0.1), 0);
        for (const s of [1, -1]) this.hand(munna, s, s * 0.2, 0.12, 0.08, jump);
        break;
      }
      case 'sulk':
        munna.mesh.rotation.y = -0.75 + 2.0 * smooth(t / 0.8);
        for (const s of [1, -1]) this.hand(munna, s, -s * 0.05, -0.02, 0.07, smooth(t / 0.8));
        this.look(mother, 0.58, 0.7, 0.1);
        munna.pose[AT.head] += 0.4 * smooth(t / 0.8);
        break;
      case 'newcups':
        munna.mesh.rotation.y = 1.25 - 0.7 * smooth((t - 2.2) / 1.2);
        for (const s of [1, -1]) this.hand(munna, s, -s * 0.05, -0.02, 0.07, 1 - smooth((t - 2.2) / 1.2));
        this.hand(mother, 1, 0.1, -0.1, 0.25, during(t, 0.4, 99));
        this.look(mother, 0.1, 0.45, 0.55);
        this.look(munna, -0.1, 0.45, 0.6, smooth((t - 2.2) / 1));
        break;
      case 'clap':
        clap(mother, M, T, during(t, 0.4, 99)); clap(munna, B, T + 0.2, during(t, 0.5, 99));
        this.look(mother, 0.58, 0.7, 0.1); this.look(munna, -0.62, 0.8, 0);
        break;
      case 'happy':
        this.look(munna, child.x, child.y, child.z); this.look(mother, 0.58, 0.7, 0.1);
        wave(munna, B, T, during(t, 0.4, 99)); wave(munna, B, T + 0.3, during(t, 0.6, 99), -1);
        break;
      case 'milk': {
        this.look(munna, 0.4, 0.2, 0.55); this.look(mother, -0.3, 0.2, 0.55);
        const sip = 0.5 + 0.5 * Math.sin(t * 2.4);
        this.hand(munna, 1, 0.02, 0.12 - 0.18 * (1 - sip), 0.09 + 0.08 * (1 - sip), during(t, 0.6, 99));
        this.hand(mother, -1, -0.02, 0.12 - 0.18 * sip, 0.09 + 0.08 * sip, during(t, 1, 99));
        break;
      }
      case 'together':
        clap(mother, M, T, during(t, 0.4, 99) * 0.8, 1.5); clap(munna, B, T, during(t, 0.4, 99) * 0.8, 1.5);
        this.look(mother, child.x, child.y, child.z); this.look(munna, moon.x, moon.y, moon.z);
        break;
      case 'bye':
      default:
        this.look(mother, child.x, child.y, child.z); this.look(munna, moon.x, moon.y, moon.z);
        wave(munna, B, T, during(t, 0.5, 99)); wave(mother, M, T + 0.5, during(t, 1, 99), -1);
        break;
    }
    strike(mother, M);
    strike(munna, B);
  },

  remove() {
    this.left = true;
    this.mother?.free();
    this.munna?.free();
    this.el.removeObject3D('people');
  },
});

/** A hand put at a place in front of the chest, in metres, in the chest's directions. */
function graspHand(figure, s, x, y, z, much) { grasp(figure, figure.pose, s, x, y, z, much, 0.6); }

/* ------------------------------------------------------- the elephant -- */

/**
 * The elephant's festive dress: a red cloth with a gold border over its
 * back, tassels at the corners, and a painted cloth down its forehead. Made
 * in the elephant model's own metres (it stands 3.1 m tall, its head
 * towards +z) and put inside the elephant object called `on`, so it goes
 * wherever the elephant goes and is shown whenever the elephant is.
 */
AFRAME.registerComponent('jhool', {
  schema: {
    on: { type: 'string', default: '' },
    /** Its back: how high the top of it is, and the cloth's middle along it. */
    back: { type: 'number', default: 2.72 },
    middle: { type: 'number', default: -0.35 },
    head: { type: 'vec3', default: { x: 0, y: 2.45, z: 1.62 } },
    howdah: { type: 'boolean', default: true },
  },

  init() {
    const { back, middle, head } = this.data;
    const parts = [];
    // The cloth: a piece of a tube lying along the back, open at the bottom.
    const cloth = new THREE.CylinderGeometry(0.92, 0.92, 1.7, 28, 1, true, -1.25, 2.5);
    parts.push({ geometry: cloth, matrix: place(0, back - 0.92, middle, { rx: Math.PI / 2, ry: 0 }), color: '#b3122a', shade: [0.7, 1.05] });
    const border = new THREE.CylinderGeometry(0.935, 0.935, 1.74, 28, 1, true, -1.3, 0.12);
    parts.push({ geometry: border, matrix: place(0, back - 0.92, middle, { rx: Math.PI / 2 }), color: '#e8b923' });
    parts.push({ geometry: new THREE.CylinderGeometry(0.935, 0.935, 1.74, 28, 1, true, 1.18, 0.12), matrix: place(0, back - 0.92, middle, { rx: Math.PI / 2 }), color: '#e8b923' });
    // Gold bands across it, front and back.
    for (const z of [-0.82, 0.82]) {
      parts.push({ geometry: new THREE.CylinderGeometry(0.94, 0.94, 0.07, 28, 1, true, -1.3, 2.6), matrix: place(0, back - 0.92, middle + z, { rx: Math.PI / 2 }), color: '#f0c537' });
    }
    // Tassels hanging at the four corners.
    for (const sx of [-1, 1]) for (const z of [-0.8, 0.8]) {
      const x = sx * 0.92 * Math.sin(1.25), y = back - 0.92 + 0.92 * Math.cos(1.25);
      parts.push({ geometry: new THREE.ConeGeometry(0.06, 0.22, 8), matrix: place(x, y - 0.12, middle + z, { rx: Math.PI }), color: '#f0c537' });
    }
    // The forehead piece: a long painted cloth down the face, with a round gold boss.
    parts.push({ geometry: new THREE.BoxGeometry(0.42, 0.9, 0.03), matrix: place(head.x, head.y - 0.35, head.z, { rx: -0.32 }), color: '#1f4fb0' });
    parts.push({ geometry: new THREE.BoxGeometry(0.46, 0.06, 0.035), matrix: place(head.x, head.y + 0.08, head.z + 0.14, { rx: -0.32 }), color: '#f0c537' });
    parts.push({ geometry: new THREE.BoxGeometry(0.46, 0.06, 0.035), matrix: place(head.x, head.y - 0.78, head.z - 0.15, { rx: -0.32 }), color: '#f0c537' });
    parts.push({ geometry: new THREE.SphereGeometry(0.09, 14, 8), matrix: place(head.x, head.y - 0.3, head.z + 0.04, { sz: 0.45 }), color: '#f0c537' });
    if (this.data.howdah) {
      // The howdah: a wooden seat with a red cushion, a gold rail round it, four posts and a little red roof.
      const y = back - 0.42, z = middle + 0.1;
      parts.push({ geometry: new THREE.BoxGeometry(0.95, 0.14, 1.1), matrix: place(0, y + 0.07, z), color: '#7a4a24' });
      parts.push({ geometry: new THREE.BoxGeometry(0.85, 0.1, 1.0), matrix: place(0, y + 0.19, z), color: '#d43a3a' });
      for (const sx of [-1, 1]) {
        parts.push({ geometry: new THREE.BoxGeometry(0.04, 0.04, 1.1), matrix: place(sx * 0.47, y + 0.34, z), color: '#f0c537' });
        for (const sz of [-1, 1]) parts.push({ geometry: new THREE.CylinderGeometry(0.025, 0.025, 0.75, 6), matrix: place(sx * 0.45, y + 0.5, z + sz * 0.52), color: '#f0c537' });
      }
      for (const sz of [-1, 1]) parts.push({ geometry: new THREE.BoxGeometry(0.95, 0.04, 0.04), matrix: place(0, y + 0.34, z + sz * 0.55), color: '#f0c537' });
      parts.push({ geometry: new THREE.ConeGeometry(0.78, 0.4, 4), matrix: place(0, y + 1.05, z, { ry: Math.PI / 4, sz: 1.15 }), color: '#c41f3a' });
      parts.push({ geometry: new THREE.SphereGeometry(0.07, 10, 8), matrix: place(0, y + 1.28, z), color: '#f0c537' });
    }
    this.mesh = solid(parts, true);
    this.attach = this.attach.bind(this);
    this.attach();
  },

  attach() {
    const target = this.data.on && document.getElementById(this.data.on);
    if (!target) { setTimeout(this.attach, 200); return; }
    if (this.left) return;
    target.object3D.add(this.mesh);
  },

  remove() {
    this.left = true;
    this.mesh.parent?.remove(this.mesh);
  },
});

/* -------------------------------------------- the girl at her door -- */

/**
 * The girl at the door of her house in the elephant poem, and what she does
 * on each step: `acts` in step order (hello, look, clap, usher, offer, chair,
 * laugh, wave); `looks` is where she looks on each step, "x z" on the land
 * (the elephant, mostly), separated by `;`.
 */
AFRAME.registerComponent('hathilife', {
  schema: {
    acts: { type: 'string', default: '' },
    looks: { type: 'string', default: '' },
    facing: { type: 'number', default: 0 },
  },

  init() {
    this.root = new THREE.Group();
    this.el.setObject3D('people', this.root);
    this.acts = this.data.acts.split(/\s+/).filter(Boolean);
    this.looks = this.data.looks.split(';').map((s) => s.trim().split(/\s+/).map(Number));
    fetchModels(this.el.sceneEl, ['girl']).then((models) => {
      if (this.left) return;
      this.girl = person(models, { kind: 'girl', height: 1.08, tone: 2, own: { top: '#f07ab0', bottom: '#6b3fa0' } }, true);
      this.girl.mesh.rotation.y = this.data.facing * Math.PI / 180;
      this.root.add(this.girl.mesh);
    });
  },

  tick() {
    if (!this.girl || !showing(this.el)) return;
    const n = Math.max(0, stepNumber() - 1);
    const act = this.acts[n] ?? 'wave';
    const [lx, lz] = this.looks[n] ?? [0, 3];
    const t = stepSeconds(), T = lessonSeconds();
    const g = this.girl, p = g.pose, { h } = g.size;
    const here = this.el.object3D.position, f = g.mesh.rotation.y;

    stand(g, p, T, 3);
    const dx = lx - here.x, dz = lz - here.z;
    switch (act) {
      case 'hello': case 'wave': wave(g, p, T, during(t, 0.5, 99)); break;
      case 'clap': clap(g, p, T, during(t, 0.6, 99)); break;
      case 'usher': usher(g, p, during(t, 0.4, 99)); wave(g, p, T, during(t, 1.5, 99) * 0.7, -1); break;
      case 'offer':
        // Both hands out in front, palms up: "have some!"
        for (const s of [1, -1]) grasp(g, p, s, s * h * 0.09, -h * 0.17, h * 0.27, during(t, 0.4, 99), 0.5);
        break;
      case 'chair': usher(g, p, during(t, 0.4, 99), -1); break;
      case 'laugh': {
        // Hands to her cheeks, then a little hop and a clap.
        const k = during(t, 0.3, 2.2);
        for (const s of [1, -1]) grasp(g, p, s, s * h * 0.07, h * 0.18, h * 0.1, k, 0.9);
        clap(g, p, T, during(t, 2.4, 99));
        break;
      }
      default: break;
    }
    lookAt(p, dx * Math.cos(f) - dz * Math.sin(f), dx * Math.sin(f) + dz * Math.cos(f), 1.2, 1);
    strike(g, p);
  },

  remove() {
    this.left = true;
    this.girl?.free();
    this.el.removeObject3D('people');
  },
});
