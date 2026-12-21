/**
 * The hill of the rhyme "Jack and Jill" (tools/build/rhymejackjill.js), and
 * Jack and Jill on it.
 *
 *   jackhill     the land, drawn in plain bright colours like a picture book
 *                (Manas sent a cartoon of the rhyme to go by, 22 December
 *                2026): a wide green field, one round green hill, a brown
 *                earth path winding up its front with pale stones along it,
 *                a stone well on top with two posts, a beam, a wheel and a
 *                rope, a cottage with a red roof far off, soft hills on the
 *                horizon and a warm sun. The sky and its clouds are
 *                `cosysky` (cosyfarm.js); the trees, bushes, flowers and
 *                fence are models stood by `planted`.
 *   jackjilllife Jack, Jill, the red pail, the rope, the water and the stars
 *                round Jack's head, line by line:
 *                hello    at the foot of the path, close; they wave, and Jack
 *                         holds up the pail;
 *                up       they go up the path side by side, the pail
 *                         swinging, and the child walks up behind them;
 *                fetch    Jack hooks the pail on, lets it down the well and
 *                         pulls it up brimming and dripping; they cheer;
 *                fell     Jack sets off down with the full pail, trips, and
 *                         tumbles head over heels down the path to the
 *                         child's feet, the pail bouncing beside him and
 *                         the water flying out of it; he sits up holding his
 *                         head, with little stars going round it;
 *                tumble   Jill comes tumbling after and ends up sitting
 *                         beside him;
 *                fine     up they get, dust themselves off, jump and laugh;
 *                together, bye  close and big; they clap along, and wave.
 *
 * A tumble is a roll, not a fall: the child curls up as if sitting and goes
 * over and over down the path, and comes out of it sitting up. Nothing is
 * hurt or broken, and the next line shows them both up and laughing.
 *
 * WHEN each thing happens is in jackjill-plan.js (`BEATS`), as parts of each
 * step's spoken time; the lesson tool hands this the steps' lengths. As in
 * rainhouse.js nothing here remembers anything: each frame asks "this far
 * into the step called `fell`: where is Jack?", so a paused lesson holds
 * still and thirty headsets agree.
 */

import { BEATS, CLIMB, HILL, PAIL_BOUNCES, PAIL_REST, PATH, PATH_WIDE, SPOTS, TUMBLE, WELL, along, heightAt } from './jackjill-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, hop, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, between, graspAt, still, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 between two moments, 0 outside them, with `soft` of rise and fall inside its ends. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;

/** A stand-in for chance that gives the same numbers every time. */
function seeded(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** Soft, slow unevenness across the grass: lighter and darker patches. */
const patch = (x, z) =>
  0.5 +
  0.22 * Math.sin(x * 0.21 + 1.3) * Math.cos(z * 0.19 - 0.4) +
  0.16 * Math.sin(x * 0.53 - z * 0.41 + 2.1) +
  0.12 * Math.cos(x * 0.97 + z * 0.83);

/** The well's numbers, in the land. */
const WELL_Y = heightAt(WELL.x, WELL.z);
const WHEEL = { x: WELL.x, y: WELL_Y + WELL.beam - 0.27, z: WELL.z, r: WELL.wheel };
/** Which way the ground faces at a place: straight up on the flat, tipped on the hill. */
function groundUp(x, z, out) {
  const e = 0.15;
  return out.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize();
}

/* ------------------------------------------------------------------ land -- */

AFRAME.registerComponent('jackhill', {
  schema: {
    grass: { type: 'color', default: '#6ccb3a' },
    shade: { type: 'color', default: '#4fb32c' },
    path: { type: 'color', default: '#c98349' },
    pathEdge: { type: 'color', default: '#a8683a' },
    stone: { type: 'color', default: '#b9b0c4' },
    wood: { type: 'color', default: '#b9692c' },
    /** Where the sun stands, as the stage's own light has it ("x y z" from the child): drawn there, far off. */
    sun: { type: 'vec3', default: { x: -9, y: 12, z: 6 } },
    seed: { type: 'int', default: 5 },
  },

  init() {
    this.light = new THREE.Color(this.data.grass);
    this.dark = new THREE.Color(this.data.shade);
    const root = new THREE.Group();
    root.add(this.field(), this.hill(), this.things());
    this.sun = this.sunDisc();
    root.add(this.sun);
    this.el.setObject3D('mesh', root);
  },

  /** The colour of the grass at a place. */
  tint(x, z, out) {
    return out.copy(this.dark).lerp(this.light, clamp01(patch(x, z)));
  },

  grassMesh(geometry) {
    const position = geometry.getAttribute('position');
    const colours = new Float32Array(position.count * 3);
    const tint = new THREE.Color();
    for (let i = 0; i < position.count; i += 1) this.tint(position.getX(i), position.getZ(i), tint).toArray(colours, i * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
    mesh.userData.castShadow = false;
    return mesh;
  },

  /** The flat grass, out to the far hills. */
  field() {
    const geometry = new THREE.PlaneGeometry(320, 320, 64, 64);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, -0.03, -20);
    return this.grassMesh(geometry);
  },

  /** The hill: a sheet of the same grass, every corner of it raised to the hill's height. */
  hill() {
    const half = HILL.radius * HILL.wide + 0.8, deep = HILL.radius + 0.8;
    const geometry = new THREE.PlaneGeometry(half * 2, deep * 2, Math.round(half / 0.1), Math.round(deep / 0.1));
    geometry.rotateX(-Math.PI / 2);
    const pos = geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i) + HILL.x, z = pos.getZ(i) + HILL.z;
      pos.setXYZ(i, x, heightAt(x, z), z);
    }
    geometry.computeVertexNormals();
    return this.grassMesh(geometry);
  },

  /** A strip `wide` metres across laid on the land along the path, `lift` above it. Its width wanders a little, as a trodden path's does. */
  strip(wide, lift, from = 0, to = PATH.length) {
    const across = 6;
    const position = [], index = [];
    const steps = Math.round((to - from) / 0.12);
    for (let i = 0; i <= steps; i += 1) {
      const g = from + ((to - from) * i) / steps;
      const w = along(PATH, g);
      const sx = -Math.cos(w.facing), sz = Math.sin(w.facing);
      const here = wide * (1 + 0.07 * Math.sin(g * 1.9) + 0.05 * Math.sin(g * 4.3 + 1));
      // Narrowing to a point at its two ends.
      const end = Math.max(0, Math.min(1, (g - from) / 0.5, (to - g) / 0.5)) ** 0.5;
      for (let j = 0; j <= across; j += 1) {
        const off = (j / across - 0.5) * here * Math.max(0.05, end);
        const x = w.x + sx * off, z = w.z + sz * off;
        position.push(x, heightAt(x, z) + lift, z);
      }
      if (i < steps) {
        for (let j = 0; j < across; j += 1) {
          const a = i * (across + 1) + j, b = a + across + 1;
          // Wound so the strip faces up.
          index.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  },

  /** The path, its stones, the well, the cottage and the far hills: one mesh. */
  things() {
    const { path, pathEdge, stone, wood } = this.data;
    const random = seeded(this.data.seed);
    const parts = [];
    const tone = (base, spread = 0.1) => `#${new THREE.Color(base).multiplyScalar(1 + (random() - 0.5) * spread * 2).getHexString()}`;

    // The path: a darker edge under a lighter middle.
    parts.push({ geometry: this.strip(PATH_WIDE + 0.3, 0.02), color: pathEdge });
    parts.push({ geometry: this.strip(PATH_WIDE, 0.035), color: path });
    // Pale stones along its two sides.
    for (let g = 0.9; g < PATH.length - 0.9; g += 0.62 + random() * 0.5) {
      const w = along(PATH, g);
      const side = random() < 0.5 ? -1 : 1;
      const off = side * (PATH_WIDE / 2 + 0.2 + random() * 0.16);
      const x = w.x - Math.cos(w.facing) * off, z = w.z + Math.sin(w.facing) * off;
      const r = 0.07 + random() * 0.075;
      parts.push({
        geometry: new THREE.IcosahedronGeometry(r, 1),
        matrix: place(x, heightAt(x, z) + r * 0.3, z, { ry: random() * 3, sy: 0.62, sx: 1 + random() * 0.4 }),
        color: tone('#d9d3c8', 0.08), shade: [0.82, 1.05],
      });
    }

    // The well: an apron of flat stone, a ring of round-cornered stones four courses high, and a cap.
    parts.push({ geometry: new THREE.CylinderGeometry(1.12, 1.2, 0.1, 28), matrix: place(WELL.x, WELL_Y + 0.02, WELL.z), color: '#cfc8d6', shade: [0.85, 1] });
    const ring = 12, courses = 4, tall = (WELL.high - 0.1) / courses;
    for (let course = 0; course < courses; course += 1) {
      for (let i = 0; i < ring; i += 1) {
        const a = ((i + (course % 2) * 0.5) / ring) * TAU;
        const r = WELL.radius - 0.09;
        parts.push({
          geometry: new THREE.BoxGeometry(0.31, tall - 0.012, 0.2),
          matrix: place(WELL.x + Math.sin(a) * r, WELL_Y + 0.07 + tall * (course + 0.5), WELL.z + Math.cos(a) * r, { ry: a }),
          color: tone((i + course) % 3 ? stone : '#a79db5', 0.07), shade: [0.86, 1.04],
        });
      }
    }
    parts.push({ geometry: new THREE.CylinderGeometry(WELL.radius + 0.04, WELL.radius + 0.04, 0.1, 28, 1, true), matrix: place(WELL.x, WELL_Y + WELL.high - 0.02, WELL.z), color: '#ddd6e3' });
    parts.push({ geometry: new THREE.RingGeometry(WELL.radius - 0.2, WELL.radius + 0.04, 28), matrix: place(WELL.x, WELL_Y + WELL.high + 0.03, WELL.z, { rx: -Math.PI / 2 }), color: '#e6e0ea' });
    // Inside: dark stone going down, and the water.
    parts.push({ geometry: new THREE.CylinderGeometry(WELL.radius - 0.19, WELL.radius - 0.19, 1.2, 20, 1, true), matrix: place(WELL.x, WELL_Y + WELL.high - 0.58, WELL.z), color: '#4b4458', shade: [0.3, 0.9] });
    parts.push({ geometry: new THREE.CircleGeometry(WELL.radius - 0.19, 20), matrix: place(WELL.x, WELL_Y + 0.12, WELL.z, { rx: -Math.PI / 2 }), color: '#2f6fa8' });

    // The posts, left and right, the beam across them, and the cheeks the wheel hangs between.
    const top = WELL_Y + WELL.beam;
    for (const s of [-1, 1]) {
      parts.push(rod([WELL.x + s * WELL.posts, WELL_Y, WELL.z], [WELL.x + s * WELL.posts, top + 0.1, WELL.z], 0.075, wood, 8));
      parts.push({ geometry: new THREE.CylinderGeometry(0.12, 0.14, 0.14, 8), matrix: place(WELL.x + s * WELL.posts, WELL_Y + 0.1, WELL.z), color: '#cfc8d6' });
      parts.push({ geometry: new THREE.BoxGeometry(0.025, 0.3, 0.05), matrix: place(WHEEL.x, WHEEL.y + 0.1, WHEEL.z + s * 0.05), color: '#6b4324' });
    }
    parts.push(rod([WELL.x - WELL.posts - 0.16, top, WELL.z], [WELL.x + WELL.posts + 0.16, top, WELL.z], 0.065, '#a55a24', 8));
    // The peg on the left post that the loose end of the rope is tied to.
    parts.push(rod([WELL.x - WELL.posts, WELL_Y + 1.02, WELL.z + 0.05], [WELL.x - WELL.posts, WELL_Y + 1.02, WELL.z + 0.2], 0.022, '#6b4324', 5));

    // A cottage far off to the left: cream walls, a red roof, a door, two windows and a chimney.
    {
      const cx = -13, cz = -15, turn = 0.75;
      const put = (geometry, x, y, z, color, o = {}) => parts.push({
        geometry,
        matrix: place(cx, 0, cz, { ry: turn }).multiply(place(x, y, z, o)),
        color, shade: o.shade,
      });
      put(new THREE.BoxGeometry(4.4, 2.5, 3.4), 0, 1.25, 0, '#fff1cf', { shade: [0.9, 1.02] });
      const roof = new THREE.CylinderGeometry(0.001, 3.5, 1.9, 4, 1);
      roof.rotateY(Math.PI / 4);
      put(roof, 0, 3.45, 0, '#e04a35', { sx: 1.0, sz: 0.82, shade: [0.85, 1.05] });
      put(new THREE.BoxGeometry(0.85, 1.6, 0.08), 0, 0.8, 1.72, '#8a4f24');
      for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.8, 0.75, 0.08), s * 1.35, 1.45, 1.72, '#6ec1f0');
      put(new THREE.BoxGeometry(0.5, 1.1, 0.5), 1.1, 3.7, -0.3, '#c9512f');
    }

    // Far hills: wide low domes in a ring, the far ones bluer, as far things are. Low, so the hill of the rhyme stands against the sky.
    const near = new THREE.Color('#74c95a'), far = new THREE.Color('#9fd0c4'), tint = new THREE.Color();
    for (let i = 0; i < 15; i += 1) {
      const round = ((i + random() * 0.6) / 15) * TAU;
      const out = 85 + random() * 50;
      const wide = 22 + random() * 24;
      const dome = new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2);
      tint.copy(near).lerp(far, (out - 85) / 50);
      parts.push({
        geometry: dome,
        matrix: place(Math.sin(round) * out, -0.5, -20 + Math.cos(round) * out, { ry: random() * 3, sx: wide, sy: 4 + random() * 6, sz: wide * (0.7 + random() * 0.5) }),
        color: `#${tint.getHexString()}`,
      });
    }

    const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
    mesh.frustumCulled = false;
    return mesh;
  },

  /** The sun: a warm disc with a soft ring of light round it, far off where the light comes from. */
  sunDisc() {
    const group = new THREE.Group();
    const basic = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, fog: false, depthWrite: false, toneMapped: false });
    const glow = new THREE.Mesh(new THREE.CircleGeometry(30, 40), basic('#fff3b8', 0.35));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(17, 40), basic('#ffe45c', 1));
    disc.position.z = 0.5;
    group.add(glow, disc);
    group.traverse((o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; o.frustumCulled = false; o.renderOrder = -5; });
    const { x, y, z } = this.data.sun;
    this.sunWay = new THREE.Vector3(x, y, z).normalize().multiplyScalar(215);
    return group;
  },

  tick() {
    // The land may be sliding past the child (travel.js). The sun does not: it stays where the light is.
    const land = this.el.parentNode?.object3D;
    if (!land || !this.sun) return;
    this.sun.position.copy(land.position).negate().add(this.sunWay);
    this.sun.lookAt(-land.position.x, 1.2 - land.position.y, -land.position.z);
    this.sun.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  remove() {
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- the children -- */

/** Storybook children, a little bigger than the child watching: so they fill the view. */
const TALL = { jack: 1.3, jill: 1.24 };
/** Their heads are made this much bigger than the models': rounder, younger, easier to read from across a hill. */
const HEAD = 1.14;

/** The rope: how much hangs from the wheel with the pail at rest above the well's mouth, and with it down in the water. */
const ROPE = { rest: 0.5, deep: WELL.beam - 0.27 - 0.28 };
/** The pail: how wide its mouth is and how tall it is. */
const PAIL = { r: 0.17, foot: 0.12, tall: 0.27 };
const DROPS = 44;
const GRAVITY = 6.5;

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const axis = new THREE.Vector3();
const spin = new THREE.Quaternion();
const face = new THREE.Quaternion();
const lie = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const ropeFrom = new THREE.Vector3();
const ropeDir = new THREE.Vector3();
const grip = new THREE.Vector3();
const eyes = new THREE.Vector3();
const drop = new THREE.Object3D();

const facingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * smooth(k);

/**
 * Sitting on the grass with the legs out in front, leaning back on the hands:
 * how a child sits up after a tumble. (Cross-legged, as a class sits on its
 * mat, a skirt bunches up into a ball.)
 */
function sitUp(kid, p, t, seed) {
  still(p);
  const { h, hipY } = kid.size;
  const rock = Math.sin(t * 0.8 + seed * 2.9);
  p[AT.y] = (kid.size.seat ?? h * 0.082) - hipY;
  p[AT.lean] = -0.16;
  p[AT.tilt] = 0.02 * rock;
  p[AT.chest] = 0.2 + 0.012 * Math.sin(t * 1.9 + seed);
  p[AT.head] = -0.04;
  for (let s = 1; s >= -1; s -= 2) {
    const l = s > 0 ? AT.legR : AT.legL;
    // One knee a little higher than the other.
    const up = s > 0 ? 0.1 : 0;
    p[l] = 1.42 + up; p[l + 1] = 0.13; p[l + 2] = 0; p[l + 3] = 0.3 + up * 2.4; p[l + 4] = -0.35;
    // A hand on the grass each side, a little behind.
    graspAt(kid, p, s, s * 0.2 * h, 0.02 * h, -0.07 * h);
  }
  return p;
}

/** Curled into a ball: knees to the chest, arms round them, chin down. What goes head over heels. */
function tuck(kid, p) {
  still(p);
  const { h, hipY } = kid.size;
  p[AT.y] = (kid.size.seat ?? h * 0.082) - hipY;
  p[AT.lean] = 0.35;
  p[AT.chest] = 0.55;
  p[AT.head] = 0.5;
  for (let s = 1; s >= -1; s -= 2) {
    const l = s > 0 ? AT.legR : AT.legL;
    p[l] = 2.05; p[l + 1] = 0.12; p[l + 2] = 0; p[l + 3] = 2.2; p[l + 4] = 0.2;
    const a = s > 0 ? AT.armR : AT.armL;
    p[a] = 1.25; p[a + 1] = 0.05; p[a + 2] = 0.5; p[a + 3] = 1.1;
  }
  return p;
}

AFRAME.registerComponent('jackjilllife', {
  schema: {
    acts: { type: 'string', default: 'hello up fetch fell tumble fine together bye' },
    /** How many seconds each step lasts, and how many of them the child spends walking before the voice begins. Written by the lesson tool. */
    times: { type: 'string', default: '9.4 13.8 8.4 8.4 8 10.6 24.3 11' },
    walks: { type: 'string', default: '0 4.1 0 0 0 0 0 0' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    const numbers = (text) => text.trim().split(/\s+/).map(Number);
    this.times = numbers(this.data.times);
    this.walks = numbers(this.data.walks);
    this.root = new THREE.Group();
    this.undo = new THREE.Matrix4();
    this.child = new THREE.Vector3(0, 1.2, 0.2);
    this.el.setObject3D('life', this.root);

    this.makePail();
    this.makeRope();
    this.makeStars();
    this.makeWater();

    fetchModels(this.el.sceneEl, ['boy', 'girl']).then((models) => {
      if (this.left) return;
      this.jack = person(models, { kind: 'boy', height: TALL.jack, tone: 0, own: { top: '#f0322b', bottom: '#2c62c9' }, wear: { shirt: '#f0322b', shorts: '#2c62c9' } }, true);
      this.jill = person(models, { kind: 'girl', height: TALL.jill, tone: 0, own: { top: '#ffd21f', bottom: '#ff7a1f' }, wear: { frock: '#ffd21f' } }, true);
      for (const kid of [this.jack, this.jill]) {
        kid.gait = gaitOf(kid, { bounce: 0.7 });
        kid.bones.head.scale.setScalar(HEAD);
        kid.mesh.frustumCulled = false;
        this.root.add(kid.mesh);
      }
      this.el.setObject3D('life', this.root);
    });
  },

  remove() {
    this.left = true;
    this.jack?.free();
    this.jill?.free();
    this.el.removeObject3D('life');
  },

  /* -------------------------------------------------------------- things -- */

  /** A red pail with a pale handle; its middle is its origin. The water heaped in it shows when it is full. */
  makePail() {
    const pail = new THREE.Group();
    const red = new THREE.MeshStandardMaterial({ color: '#ec2b2b', roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
    const pale = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(PAIL.r, PAIL.foot, PAIL.tall, 20, 1, true), red);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(PAIL.foot, 20), red);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -PAIL.tall / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(PAIL.r, 0.014, 6, 24), red);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = PAIL.tall / 2;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(PAIL.r, 0.009, 5, 18, Math.PI), pale);
    handle.position.y = PAIL.tall / 2;
    this.handle = handle;
    // The water: heaped a little over the brim, so it is seen from below as well as from above.
    this.water = new THREE.Mesh(
      new THREE.SphereGeometry(PAIL.r * 0.97, 18, 8, 0, TAU, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#45b4ff', roughness: 0.15, metalness: 0, emissive: new THREE.Color('#1f7fd6'), emissiveIntensity: 0.45 }),
    );
    this.water.scale.y = 0.8;
    this.water.position.y = PAIL.tall / 2 - 0.02;
    for (const m of [body, floor, rim, handle, this.water]) { m.userData.receiveShadow = false; pail.add(m); }
    this.water.userData.castShadow = false;
    pail.visible = false;
    this.pail = pail;
    this.root.add(pail);
  },

  /** The rope down the well, the end Jack pulls, and the wheel. */
  makeRope() {
    const hemp = new THREE.MeshStandardMaterial({ color: '#e9d7a4', roughness: 0.9 });
    const strand = () => {
      const g = new THREE.CylinderGeometry(0.014, 0.014, 1, 6);
      g.translate(0, -0.5, 0); // top at the origin, one metre down
      const m = new THREE.Mesh(g, hemp);
      m.userData.receiveShadow = false;
      this.root.add(m);
      return m;
    };
    this.rope = strand();
    this.pull = strand();
    const wheel = new THREE.Group();
    const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL.r, WHEEL.r, 0.05, 18), new THREE.MeshStandardMaterial({ color: '#7a4a25', roughness: 0.8 }));
    rimMesh.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(WHEEL.r * 1.9, 0.026, 0.056), new THREE.MeshStandardMaterial({ color: '#f1d9a0' }));
    wheel.add(rimMesh, spoke);
    wheel.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
    this.wheel = wheel;
    this.root.add(wheel);
  },

  /** Five little yellow stars in a ring, to go round a bumped head. */
  makeStars() {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 ? 0.04 : 0.095, at = (i / 10) * TAU + Math.PI / 2;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(at) * r, Math.sin(at) * r);
    }
    shape.closePath();
    const parts = [];
    for (let i = 0; i < 5; i += 1) {
      const g = new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false });
      g.translate(0, 0, -0.011);
      const at = (i / 5) * TAU;
      g.rotateZ(i * 0.5);
      g.translate(0, 0.03 * Math.sin(i * 2.4), 0.33);
      g.rotateY(at);
      parts.push({ geometry: g, color: i % 2 ? '#ffd21f' : '#ffe96b' });
    }
    const stars = new THREE.Mesh(mergeParts(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: new THREE.Color('#ffb400'), emissiveIntensity: 0.65, side: THREE.DoubleSide }));
    stars.userData.castShadow = false;
    stars.userData.receiveShadow = false;
    stars.visible = false;
    this.stars = stars;
    this.root.add(stars);
  },

  /** Drops of water, all drawn in one go, and the puddle the spilt pail leaves. */
  makeWater() {
    const wet = new THREE.MeshStandardMaterial({ color: '#63c4ff', roughness: 0.2, emissive: new THREE.Color('#2a8be0'), emissiveIntensity: 0.5 });
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), wet, DROPS);
    drops.frustumCulled = false;
    drops.userData.castShadow = false;
    drops.userData.receiveShadow = false;
    drops.count = 0;
    this.drops = drops;
    this.root.add(drops);

    const mouth = { x: PAIL_REST.x + 0.16, z: PAIL_REST.z + 0.3 };
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.36, 22), new THREE.MeshStandardMaterial({ color: '#7fd0ff', roughness: 0.12, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    puddle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), groundUp(mouth.x, mouth.z, a));
    puddle.position.set(mouth.x, heightAt(mouth.x, mouth.z) + 0.045, mouth.z);
    puddle.userData.castShadow = false;
    puddle.visible = false;
    this.puddle = puddle;
    this.root.add(puddle);

    // The water that flies out of the pail as it bounces: each drop, when it leaves, from where and how fast.
    // Times are parts of the fall (0 as Jack trips, 1 as the pail comes to rest).
    const random = seeded(31);
    this.spray = [];
    const burst = (at, n, strength) => {
      for (let i = 0; i < n; i += 1) {
        const round = random() * TAU, out = (0.5 + random() * 0.9) * strength;
        this.spray.push({ at: at + random() * 0.035, vx: Math.sin(round) * out, vy: (1.6 + random() * 1.7) * strength, vz: Math.cos(round) * out + 0.35, size: 0.028 + random() * 0.03 });
      }
    };
    burst(PAIL_LEGS[0][0] + 0.02, 9, 1);
    burst(PAIL_LEGS[1][0], 12, 1.05);
    burst(PAIL_LEGS[2][0], 9, 0.9);
    burst(PAIL_LEGS[3][0], 6, 0.7);
  },

  /** Show a drop of water at a place. */
  wet(x, y, z, size) {
    if (this.drops.count >= DROPS) return;
    drop.position.set(x, y, z);
    drop.scale.set(size, size * 1.35, size);
    drop.updateMatrix();
    this.drops.setMatrixAt(this.drops.count, drop.matrix);
    this.drops.count += 1;
  },

  /** The rope hanging `long` metres from the wheel, and its other end from the wheel to a hand, or to the peg on the post. */
  ropeTo(long, hand) {
    // Down into the well from the wheel's right side; the end Jack pulls comes off its left, towards him.
    this.rope.position.set(WHEEL.x + WHEEL.r * 0.2, WHEEL.y, WHEEL.z);
    this.rope.quaternion.identity();
    this.rope.scale.set(1, long, 1);
    this.wheel.rotation.set(0, 0, long / WHEEL.r);
    const from = ropeFrom.set(WHEEL.x - WHEEL.r, WHEEL.y, WHEEL.z);
    const to = hand ?? a.set(WELL.x - WELL.posts, WELL_Y + 1.02, WELL.z + 0.14);
    const d = ropeDir.copy(to).sub(from);
    this.pull.position.copy(from);
    this.pull.scale.set(1, Math.max(0.01, d.length()), 1);
    this.pull.quaternion.setFromUnitVectors(UP, d.normalize().negate());
  },

  /** Where the pail's middle is when it hangs from the rope `long` metres down. */
  hook(long, out) { return out.set(WHEEL.x + WHEEL.r * 0.2, WHEEL.y - long - PAIL.r - PAIL.tall / 2 + 0.02, WHEEL.z); },

  /** The pail hanging on the rope, upright, swaying a very little. */
  pailOnRope(long, full, t) {
    this.hook(long, b);
    this.pail.visible = true;
    this.pail.rotation.set(0.03 * Math.sin(t * 2.1), 0, 0.04 * Math.sin(t * 1.7));
    this.pail.position.copy(b);
    this.handle.rotation.set(0, 0, 0);
    this.water.visible = full;
  },

  /** Drips falling from the bottom of a full pail. */
  drips(t, much = 1) {
    const p = this.pail.position;
    for (let i = 0; i < 8; i += 1) {
      const fall = (t * 1.4 + i * 0.37) % 1;
      if (fall > much) continue;
      // Over the brim and down: big drops, so they are seen from where the child stands.
      this.wet(p.x + (PAIL.r + 0.02) * Math.sin(i * 2.4), p.y + PAIL.tall / 2 - fall * fall * 1.1, p.z + (PAIL.r + 0.02) * Math.cos(i * 2.4), 0.04);
    }
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Stand a child at a place on the land, facing a way, upright. */
  at(kid, x, z, facing) {
    kid.mesh.visible = true;
    kid.mesh.position.set(x, heightAt(x, z), z);
    kid.mesh.rotation.set(0, facing, 0);
  },

  /** Turn a child's head to a place in the land. */
  gaze(kid, x, y, z, much = 1) {
    const p = kid.pose, at = kid.mesh.position, f = kid.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(f) - dz * Math.sin(f), dx * Math.sin(f) + dz * Math.cos(f), y - (at.y + kid.size.h * 0.9 + p[AT.y]), much);
  },

  atChild(kid, much = 1) { this.gaze(kid, this.child.x, this.child.y, this.child.z, much); },

  /** Which way a child at a place turns to face the child watching. */
  toChild(from) { return Math.atan2(this.child.x - from.x, this.child.z - from.z); },

  /** A hand at a place in the land. */
  reach(kid, s, x, y, z, much = 1) {
    const at = kid.mesh.position, f = kid.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    graspAt(kid, kid.pose, s, dx * Math.cos(f) - dz * Math.sin(f), y - at.y, dx * Math.sin(f) + dz * Math.cos(f), much);
  },

  pose(kid) { strike(kid); kid.mesh.updateWorldMatrix(true, true); },

  /** Where the middle of a hand is, in the land (after `pose`). */
  hand(kid, s, out) {
    const k = kid.size.foreArm;
    return out.set(s * kid.hang[0] * k, kid.hang[1] * k, kid.hang[2] * k)
      .applyMatrix4(kid.bones[s > 0 ? 'foreR' : 'foreL'].matrixWorld).applyMatrix4(this.undo);
  },

  /** Where the top of a child's head is, in the land (after `pose`). */
  crown(kid, out) {
    return out.set(0, kid.size.h * 0.15 * HEAD, 0).applyMatrix4(kid.bones.head.matrixWorld).applyMatrix4(this.undo);
  },

  /** The pail in a child's hand, by its handle (after `pose`), swinging `swing` radians. */
  pailInHand(kid, s, full, swing = 0) {
    this.hand(kid, s, a);
    const hang = PAIL.r + PAIL.tall / 2 - 0.02;
    const f = kid.mesh.rotation.y;
    this.pail.visible = true;
    // It swings forwards and back, as the arm does.
    this.pail.rotation.set(0, f, 0);
    this.pail.rotateX(swing);
    this.pail.position.set(a.x - Math.sin(f) * Math.sin(swing) * hang, a.y - Math.cos(swing) * hang, a.z - Math.cos(f) * Math.sin(swing) * hang);
    this.handle.rotation.set(0, 0, 0);
    this.water.visible = full;
  },

  /** The pail on its side on the grass where it came to rest, its mouth to the child, empty; and the puddle before it. */
  pailSpilt(much = 1) {
    this.pail.visible = true;
    this.pail.quaternion.copy(PAIL_LIES);
    this.pail.position.set(PAIL_REST.x, heightAt(PAIL_REST.x, PAIL_REST.z) + PAIL.r * 0.9, PAIL_REST.z);
    this.handle.rotation.set(-1.25, 0, 0);
    this.water.visible = false;
    this.puddle.visible = much > 0.01;
    this.puddle.scale.set(1.25 * smooth(much), 0.8 * smooth(much), 1);
  },

  /** Walk a child `gone` metres along a way. */
  walkWay(kid, line, gone, t, seed, endFacing) {
    const w = along(line, gone);
    if (w.done) {
      this.at(kid, w.x, w.z, endFacing ?? w.facing);
      stand(kid, kid.pose, t, seed);
    } else {
      this.at(kid, w.x, w.z, w.facing);
      walk(kid, kid.pose, gone, kid.gait, t, seed);
    }
    return w;
  },

  /**
   * The tumble, `u` of the way through (0 to 1). First the child stumbles
   * forward at the top; then, curled up as if sitting, goes head over heels
   * down the way to its end, bouncing a little, and comes out of it sitting
   * up, facing the way they came.
   */
  roll(kid, line, u, t, seed, turns) {
    const h = kid.size.h;
    const centre = h * 0.25;
    const trip = smooth(u / 0.14);
    // Slow over the edge, quick down the steep part, and rolling to a stop.
    const e = clamp01((u - 0.1) / 0.9);
    const rolled = e < 0.5 ? 2 * e * e : 1 - ((1 - e) ** 2) * 2;
    const w = along(line, rolled * line.length);
    const angle = 0.6 * trip * (1 - rolled) + turns * TAU * rolled;

    // The pose: standing and pitching forward, arms out; then a ball; and out of the ball, sitting up.
    const [one, other] = kid.spare;
    if (u < 0.5) {
      stand(kid, one, t, seed);
      one[AT.lean] += 0.35 * trip;
      for (const s of [1, -1]) one[s > 0 ? AT.armR : AT.armL] += 1.2 * trip;
      between(kid.pose, one, tuck(kid, other), smooth((u - 0.08) / 0.12));
    } else {
      between(kid.pose, tuck(kid, one), sitUp(kid, other, t, seed), smooth((u - 0.86) / 0.14));
    }

    // Where the ball is: on the slope, its middle `centre` above the ground, hopping as it goes over.
    const hopping = Math.abs(Math.sin(angle)) * 0.13 * h * Math.sin(Math.PI * rolled);
    const y = heightAt(w.x, w.z) + centre + hopping;
    const fx = Math.sin(w.facing), fz = Math.cos(w.facing);
    axis.set(fz, 0, -fx);
    spin.setFromAxisAngle(axis, angle);
    face.setFromAxisAngle(UP, w.facing);
    kid.mesh.visible = true;
    kid.mesh.quaternion.copy(spin).multiply(face);
    // The feet are the figure's origin; the middle of the ball is `centre` above them.
    a.set(0, centre, 0).applyQuaternion(kid.mesh.quaternion);
    kid.mesh.position.set(w.x - a.x, y - a.y, w.z - a.z);
  },

  /** Sitting where a tumble ended, turning from the way they came to face the child (`turned` of the way). */
  sitAt(kid, line, t, seed, turned = 1) {
    const end = along(line, line.length);
    this.at(kid, end.x, end.z, turnTo(end.facing, this.toChild(end), turned));
    sitUp(kid, kid.pose, t, seed);
  },

  /** Both hands to the head, rubbing it: "ow". */
  holdHead(kid, t, much) {
    const h = kid.size.h;
    for (const s of [1, -1]) graspAt(kid, kid.pose, s, s * (0.085 + 0.012 * Math.sin(t * 7 + s)) * h, h * 0.535 + 0.01 * h * Math.cos(t * 7), 0.03 * h, much);
    kid.pose[AT.head] += 0.2 * smooth(much);
    kid.pose[AT.head + 2] += 0.1 * Math.sin(t * 2.2) * smooth(much);
  },

  /** The stars going round a child's head (after `pose`). */
  starsOver(kid, t, much) {
    if (much <= 0.01) return;
    this.crown(kid, a);
    this.stars.visible = true;
    this.stars.position.set(a.x, a.y + 0.16, a.z);
    this.stars.rotation.set(0.22, t * 4.2, 0.08);
    this.stars.scale.setScalar(smooth(much));
  },

  /** Standing at a place near the child, facing them. */
  near(kid, spot, t, seed) {
    this.at(kid, spot.x, spot.z, this.toChild(spot));
    stand(kid, kid.pose, t, seed);
  },

  /* ------------------------------------------------------- the lines -- */

  hello({ into: t, k }) {
    const { jack, jill } = this;
    const B = BEATS.hello;
    const show = during(k, B.show[0], B.show[1], 0.05);

    this.near(jack, SPOTS.jackFoot, t, 1);
    wave(jack, jack.pose, t, during(t, 0.4, 99) * (1 - show * 0.5), 1);
    // The pail held up for the child to see.
    this.reach(jack, -1, SPOTS.jackFoot.x - 0.3, jack.size.h * 0.74, SPOTS.jackFoot.z + 0.34, show);
    this.atChild(jack);
    this.pose(jack);
    this.pailInHand(jack, -1, false, 0.1 * Math.sin(t * 2.4) * (1 - show));

    const hopping = clamp01((k - B.hop) / 0.09);
    this.at(jill, SPOTS.jillFoot.x, SPOTS.jillFoot.z, this.toChild(SPOTS.jillFoot));
    if (hopping > 0 && hopping < 1) hop(jill, jill.pose, hopping, t, 2);
    else stand(jill, jill.pose, t, 2);
    wave(jill, jill.pose, t + 0.4, during(t, 0.8, 99), -1);
    this.atChild(jill);
    this.pose(jill);
    this.ropeTo(ROPE.rest);
  },

  /** "Jack and Jill went up the hill": up the path side by side, the pail swinging; the child walks up behind them. */
  up({ into, t, walk: walking, long }) {
    const { jack, jill } = this;
    // Quick up the easy part with the child behind them, slower up the steep top; they are at the well by `arrive`.
    const turn = 0.45;
    const fast = CLIMB.ahead / Math.max(1, walking - turn * 0.6);
    const left = Math.max(1.2, BEATS.up.arrive * long);
    const settle = 0.7;
    // Both at one pace, so they stay side by side: the one with less far to go is there first.
    const far = Math.max(CLIMB.jack.length, CLIMB.jill.length);
    const slow = Math.max(0.3, (far - CLIMB.ahead - fast * settle) / Math.max(0.5, left - settle));
    const more = into - walking;
    const g = into <= walking
      ? Math.max(0, into - turn * 0.6) * fast
      : CLIMB.ahead + slow * more + (fast - slow) * settle * (1 - Math.exp(-more / settle));

    const going = [[jack, CLIMB.jack, 1, SPOTS.jackFoot], [jill, CLIMB.jill, 2, SPOTS.jillFoot]];
    for (const [kid, line, seed, from] of going) {
      const w = this.walkWay(kid, line, g, into, seed, facingTo(line.pts[line.pts.length - 1], WELL));
      // Turning from the child to the hill as they set off.
      if (into < turn) kid.mesh.rotation.y = turnTo(this.toChild(from), w.facing, into / turn);
      if (w.done && kid === jill) {
        // There first, Jill turns and waves the child on up: "come and see!"; and back to the well before the next line.
        const since = (g - line.length) / slow;
        const turned = smooth((since - 0.3) / 0.6) * smooth((walking + long - into - 0.25) / 0.6);
        const spot = line.pts[line.pts.length - 1];
        kid.mesh.rotation.y = turnTo(facingTo(spot, WELL), this.toChild(spot), turned);
        wave(kid, kid.pose, into, turned, -1);
        this.atChild(kid, turned);
      } else if (w.done) {
        this.gaze(kid, WELL.x, WELL_Y + 1.3, WELL.z, 0.7);
      }
      this.pose(kid);
      if (kid === jack) this.pailInHand(jack, -1, false, w.done ? 0.06 * Math.sin(into * 2) : 0.5 * Math.sin(g * 4.4));
    }
    this.ropeTo(ROPE.rest);
  },

  /** "To fetch a pail of water": on the hook, down the well on the rope, and up brimming. */
  fetch({ into: t, k }) {
    const { jack, jill } = this;
    const B = BEATS.fetch;
    const facing = facingTo(SPOTS.jackWell, WELL);
    this.at(jack, SPOTS.jackWell.x, SPOTS.jackWell.z, facing);
    stand(jack, jack.pose, t, 1);

    // How much rope is out: on the hook, let down, a moment in the water, pulled up.
    const long = k < B.hook ? ROPE.rest
      : k < B.down ? lerp(ROPE.rest, ROPE.deep, smooth((k - B.hook) / (B.down - B.hook)))
      : k < B.dip ? ROPE.deep
      : k < B.top ? lerp(ROPE.deep, ROPE.rest, smooth((k - B.dip) / (B.top - B.dip)))
      : ROPE.rest;
    const full = k > (B.down + B.dip) / 2;

    if (k < B.hook) {
      // Hooking the pail on: he leans in and his hand takes it to the rope's end.
      const put = smooth(k / B.hook);
      jack.pose[AT.lean] += 0.3 * Math.sin(Math.PI * put);
      this.hook(ROPE.rest, b);
      this.reach(jack, -1, b.x - 0.1, b.y + 0.24, b.z + 0.05, Math.sin(Math.PI * Math.min(1, put * 1.15)));
      this.gaze(jack, b.x, b.y, b.z, 0.8);
      this.pose(jack);
      this.hand(jack, -1, a);
      this.hook(ROPE.rest, b);
      const over = smooth((put - 0.25) / 0.6);
      this.pail.visible = true;
      this.pail.rotation.set(0, 0, 0);
      this.pail.position.set(lerp(a.x, b.x, over), lerp(a.y - 0.25, b.y, over) + 0.12 * Math.sin(Math.PI * over), lerp(a.z, b.z, over));
      this.handle.rotation.set(0, 0, 0);
      this.water.visible = false;
      this.ropeTo(long);
    } else if (k < B.top) {
      // Hand over hand on the end he holds, as long as the rope is moving.
      const beat = Math.sin(long * 15);
      const hx = SPOTS.jackWell.x + 0.26 * Math.sin(facing), hz = SPOTS.jackWell.z + 0.26 * Math.cos(facing), hy = WELL_Y + jack.size.h * 0.78;
      jack.pose[AT.lean] += 0.1 - 0.06 * beat;
      this.reach(jack, 1, hx + 0.05, hy + 0.11 * beat, hz - 0.04, 1);
      this.reach(jack, -1, hx - 0.05, hy - 0.16 - 0.11 * beat, hz + 0.04, 1);
      this.gaze(jack, WELL.x, WELL_Y + 0.9, WELL.z, 0.8);
      this.pose(jack);
      this.pailOnRope(long, full, t);
      this.ropeTo(long, this.hand(jack, 1, grip));
      // A splash comes up out of the well as the pail goes in.
      const splash = (k - B.down) / (B.dip - B.down);
      if (splash > 0 && splash < 1.6) {
        for (let i = 0; i < 9; i += 1) {
          const s = splash * 0.75 - i * 0.03;
          if (s <= 0) continue;
          const round = i * 2.4, out = 0.12 + 0.05 * (i % 3);
          const y = WELL_Y + WELL.high - 0.05 + (2.6 + 0.3 * (i % 4)) * s - 0.5 * GRAVITY * s * s;
          if (y > WELL_Y + WELL.high - 0.08) this.wet(WELL.x + Math.sin(round) * out * (1 + s * 2), y, WELL.z + 0.2 + Math.cos(round) * out * (1 + s), 0.03);
        }
      }
      if (full && long < ROPE.deep - 0.35) this.drips(t);
    } else {
      // Up and brimming: he lets go and they cheer.
      const cheer = during(k, B.cheer, 9, 0.05);
      jack.mesh.rotation.y = turnTo(facing, this.toChild(SPOTS.jackWell), cheer);
      const jump = ((k - B.cheer) / 0.085) % 2;
      if (cheer > 0.6 && jump > 0 && jump < 1) hop(jack, jack.pose, jump, t, 1);
      else for (const s of [1, -1]) this.reach(jack, s, SPOTS.jackWell.x + s * 0.3, WELL_Y + jack.size.h * 1.12, SPOTS.jackWell.z + 0.1, cheer * 0.9);
      this.atChild(jack, cheer);
      this.pose(jack);
      this.pailOnRope(ROPE.rest, true, t);
      this.ropeTo(ROPE.rest);
      this.drips(t, 1 - smooth((k - B.top) / (1 - B.top)) * 0.7);
    }

    this.at(jill, SPOTS.jillWell.x, SPOTS.jillWell.z, facingTo(SPOTS.jillWell, WELL));
    stand(jill, jill.pose, t, 2);
    if (k > B.top) clap(jill, jill.pose, t, during(k, B.top, 9, 0.04), 2.5);
    this.gaze(jill, this.pail.position.x, Math.max(this.pail.position.y, WELL_Y + 0.9), this.pail.position.z, 0.9);
    this.pose(jill);
  },

  /** "Jack fell down and broke his crown": he trips at the top and tumbles down the path to the child's feet; he sits up, holding his head. */
  fell({ into: t, k, long }) {
    const { jack, jill } = this;
    const B = BEATS.fell;
    const start = TUMBLE.jack.pts[0];
    let inHand = true;

    if (k < B.trip) {
      // The pail off the hook and into his hand; then he sets off for the path with it.
      const go = clamp01((k - B.take) / (B.trip - B.take));
      const x = lerp(SPOTS.jackWell.x, start.x, go), z = lerp(SPOTS.jackWell.z, start.z, go);
      const far = Math.hypot(start.x - SPOTS.jackWell.x, start.z - SPOTS.jackWell.z);
      this.at(jack, x, z, turnTo(facingTo(SPOTS.jackWell, WELL), facingTo(SPOTS.jackWell, start), (k / B.take - 0.5) * 2));
      if (go > 0) walk(jack, jack.pose, go * far, jack.gait, t, 1);
      else stand(jack, jack.pose, t, 1);
      const take = smooth(k / B.take);
      if (take < 1) {
        this.hook(ROPE.rest, b);
        this.reach(jack, -1, b.x - 0.1, b.y + 0.24, b.z + 0.05, Math.sin(Math.PI * take));
      }
      this.pose(jack);
      this.pailInHand(jack, -1, true, 0.25 * Math.sin(go * far * 4.4));
      if (take < 1) {
        // From the hook to his hand.
        this.hook(ROPE.rest, b);
        c.copy(this.pail.position);
        this.pail.position.lerpVectors(b, c, smooth(take * 1.2));
        this.pail.rotation.set(0, 0, 0);
      }
    } else if (k < B.land) {
      this.roll(jack, TUMBLE.jack, (k - B.trip) / (B.land - B.trip), t, 1, 2);
      this.pose(jack);
      inHand = false;
    } else {
      // Sitting at the child's feet, dizzy; then both hands to his head, and the stars.
      const sat = (k - B.land) / (1 - B.land);
      this.sitAt(jack, TUMBLE.jack, t, 1, sat * 4);
      const dizzy = during(k, B.land, B.hold + 0.04, 0.03);
      jack.pose[AT.tilt] += 0.12 * Math.sin(t * 5) * dizzy;
      jack.pose[AT.head + 2] += 0.2 * Math.sin(t * 5 + 1) * dizzy;
      this.holdHead(jack, t, during(k, B.hold, 9, 0.04));
      if (sat > 0.75) this.atChild(jack, (sat - 0.75) / 0.15);
      this.pose(jack);
      this.starsOver(jack, t, during(k, B.land + 0.01, 9, 0.03));
      inHand = false;
    }

    // The pail: flung from his hand as he trips, bouncing down beside him and coming to rest on its side, the water flying out.
    if (!inHand) this.pailFalls((k - B.trip) / (B.land - B.trip), (k - B.trip) * long);

    // Jill watches from the well: hands to her face as he goes.
    const seen = during(k, B.trip + 0.02, 9, 0.05);
    this.at(jill, SPOTS.jillWell.x, SPOTS.jillWell.z, turnTo(facingTo(SPOTS.jillWell, WELL), facingTo(SPOTS.jillWell, SPOTS.jackNear), (k - B.trip) / 0.06));
    stand(jill, jill.pose, t, 2);
    for (const s of [1, -1]) graspAt(jill, jill.pose, s, s * 0.075 * jill.size.h, jill.size.h * 0.8, 0.1 * jill.size.h, seen);
    this.gaze(jill, jack.mesh.position.x, jack.mesh.position.y + 0.4, jack.mesh.position.z, 1);
    this.pose(jill);
    this.ropeTo(ROPE.rest);
  },

  /** The pail on its way down, `u` of the way (0 as it leaves his hand, 1 at rest), `since` seconds after he tripped. */
  pailFalls(u, since) {
    if (u >= 1) {
      this.pailSpilt(clamp01((u - 1) / 0.25));
    } else {
      const from = TUMBLE.jack.pts[0];
      const stops = [[from.x + 0.25, from.z + 0.1, 0.75], ...PAIL_BOUNCES.map(([x, z]) => [x, z, PAIL.r]), [PAIL_REST.x, PAIL_REST.z, PAIL.r * 0.9]];
      let leg = PAIL_LEGS.length - 1;
      while (leg > 0 && u < PAIL_LEGS[leg][0]) leg -= 1;
      const [began, high] = PAIL_LEGS[leg];
      const ends = leg + 1 < PAIL_LEGS.length ? PAIL_LEGS[leg + 1][0] : 1;
      const part = clamp01((u - began) / (ends - began));
      const [x0, z0, up0] = stops[leg], [x1, z1, up1] = stops[leg + 1];
      // The last leg is a roll along the grass, slowing; the others are bounces.
      const along1 = leg === PAIL_LEGS.length - 1 ? 1 - (1 - part) ** 2 : part;
      const x = lerp(x0, x1, along1), z = lerp(z0, z1, along1);
      const y = lerp(heightAt(x0, z0) + up0, heightAt(x1, z1) + up1, along1) + high * 4 * part * (1 - part);
      this.pail.visible = true;
      this.pail.position.set(x, Math.max(y, heightAt(x, z) + PAIL.r * 0.85), z);
      // End over end, less and less, into the way it will lie.
      axis.set(1, 0, 0.25).normalize();
      spin.setFromAxisAngle(axis, (1 - u) ** 1.6 * TAU * 2.6);
      this.pail.quaternion.copy(spin).multiply(PAIL_LIES);
      this.handle.rotation.set(-1.25 * u, 0, 0);
      this.water.visible = u < 0.08;
      this.puddle.visible = false;
    }

    // The water: every drop from where the pail was when it left, on its own way through the air.
    for (const d of this.spray) {
      const s = (u - d.at) * (since / Math.max(u, 1e-3));
      if (u < d.at || s > 1.4) continue;
      let leg = PAIL_LEGS.length - 1;
      while (leg > 0 && d.at < PAIL_LEGS[leg][0] - 0.001) leg -= 1;
      const [x0, z0] = leg === 0 ? [TUMBLE.jack.pts[0].x + 0.25, TUMBLE.jack.pts[0].z + 0.1] : PAIL_BOUNCES[leg - 1];
      const y0 = heightAt(x0, z0) + (leg === 0 ? 0.8 : PAIL.r + 0.05);
      const x = x0 + d.vx * s, z = z0 + d.vz * s, y = y0 + d.vy * s - 0.5 * GRAVITY * s * s;
      if (y > heightAt(x, z) + 0.01) this.wet(x, y, z, d.size);
    }
  },

  /** "And Jill came tumbling after": she follows him down, and they sit side by side. */
  tumble({ into: t, k, long }) {
    const { jack, jill } = this;
    const B = BEATS.tumble;
    const start = TUMBLE.jill.pts[0];

    if (k < B.trip) {
      // She runs to the edge after him.
      const go = smooth(k / B.trip);
      this.at(jill, lerp(SPOTS.jillWell.x, start.x, go), lerp(SPOTS.jillWell.z, start.z, go), facingTo(SPOTS.jillWell, SPOTS.jackNear));
      walk(jill, jill.pose, go * Math.hypot(start.x - SPOTS.jillWell.x, start.z - SPOTS.jillWell.z) * 1.6, jill.gait, t, 2);
      for (const s of [1, -1]) graspAt(jill, jill.pose, s, s * 0.075 * jill.size.h, jill.size.h * 0.8, 0.1 * jill.size.h, 1 - go);
    } else if (k < B.land) {
      this.roll(jill, TUMBLE.jill, (k - B.trip) / (B.land - B.trip), t, 2, 2);
    } else {
      const sat = (k - B.land) / (1 - B.land);
      this.sitAt(jill, TUMBLE.jill, t, 2, sat * 3);
      const dizzy = during(k, B.land, B.land + 0.1, 0.03);
      jill.pose[AT.tilt] += 0.1 * Math.sin(t * 5) * dizzy;
      // She looks at Jack, worried; then both look at the child.
      if (sat < 0.7) this.gaze(jill, jack.mesh.position.x, jack.mesh.position.y + 0.6, jack.mesh.position.z, smooth(sat / 0.15));
      else this.atChild(jill, (sat - 0.7) / 0.12);
    }
    this.pose(jill);

    // Jack, sitting, still holding his head; he looks up as she comes, and lets go when she lands.
    this.sitAt(jack, TUMBLE.jack, t, 1, 1);
    const sore = 1 - smooth((k - B.stars) / 0.12);
    this.holdHead(jack, t, sore);
    if (k < B.land) this.gaze(jack, jill.mesh.position.x, jill.mesh.position.y + 0.4, jill.mesh.position.z, smooth(k / 0.08) * 0.9);
    else if (k < B.land + (1 - B.land) * 0.7) this.gaze(jack, jill.mesh.position.x, jill.mesh.position.y + 0.6, jill.mesh.position.z, 0.9);
    else this.atChild(jack);
    this.pose(jack);
    this.starsOver(jack, t, sore);

    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  /** "Up they get": they stand, dust themselves off, jump for joy and laugh. Nobody is hurt. */
  fine({ into: t, k }) {
    const B = BEATS.fine;
    const kids = [[this.jack, TUMBLE.jack, SPOTS.jackNear, 1, 0], [this.jill, TUMBLE.jill, SPOTS.jillNear, 2, 0.012]];
    for (const [kid, line, spot, seed, late] of kids) {
      const s = k - late;
      const h = kid.size.h;
      this.at(kid, spot.x, spot.z, this.toChild(spot));
      if (s < B.up[1]) {
        // Up from sitting.
        const [sitting, standing] = kid.spare;
        sitUp(kid, sitting, t, seed);
        stand(kid, standing, t, seed);
        between(kid.pose, sitting, standing, (s - B.up[0]) / (B.up[1] - B.up[0]));
      } else if (s < B.jump[0]) {
        // Dusting off: bent a little, the hands brushing down the clothes by turns.
        stand(kid, kid.pose, t, seed);
        const dust = during(s, B.dust[0], B.dust[1], 0.02);
        kid.pose[AT.lean] += 0.22 * dust;
        kid.pose[AT.head] += 0.25 * dust;
        for (const side of [1, -1]) {
          const brush = Math.sin(t * 11 + (side > 0 ? 0 : Math.PI));
          graspAt(kid, kid.pose, side, side * 0.12 * h, h * (0.46 + 0.06 * brush), 0.14 * h, dust);
        }
      } else if (s < B.jump[1]) {
        // Two jumps for joy.
        const part = (((s - B.jump[0]) / (B.jump[1] - B.jump[0])) * 2) % 1;
        hop(kid, kid.pose, part, t, seed);
      } else {
        // Laughing: head back, shoulders shaking, a hand on the tummy; then a wave.
        stand(kid, kid.pose, t, seed);
        const waving = during(s, B.wave, 9, 0.04);
        const laugh = during(s, B.laugh, 9, 0.03) * (1 - 0.6 * waving);
        const shake = Math.sin(t * 15 + seed);
        kid.pose[AT.y] += 0.012 * h * shake * laugh;
        kid.pose[AT.lean] += -0.1 * laugh;
        kid.pose[AT.chest] += (-0.08 + 0.035 * shake) * laugh;
        kid.pose[AT.chest + 2] += 0.04 * shake * laugh;
        kid.pose[AT.head] += (-0.22 + 0.05 * shake) * laugh;
        const tummy = seed === 1 ? -1 : 1;
        graspAt(kid, kid.pose, tummy, tummy * 0.03 * h, h * 0.5, 0.13 * h, laugh);
        wave(kid, kid.pose, t + seed, waving, -tummy);
      }
      if (s > B.up[1] - 0.03) this.atChild(kid, (s - B.up[1] + 0.03) / 0.04);
      this.pose(kid);
    }
    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  /** The whole rhyme together: they clap along, sway, and wave at the end. */
  together({ into: t, k }) {
    const waving = during(k, BEATS.together.wave, 9, 0.03);
    for (const [kid, spot, seed, s] of [[this.jack, SPOTS.jackNear, 1, 1], [this.jill, SPOTS.jillNear, 2, -1]]) {
      this.near(kid, spot, t, seed);
      kid.pose[AT.tilt] += 0.06 * Math.sin(t * 2.6 + seed);
      kid.pose[AT.chest + 2] += 0.05 * Math.sin(t * 2.6 + seed);
      clap(kid, kid.pose, t, during(t, 1.2, 999) * (1 - waving), 1.25);
      wave(kid, kid.pose, t + seed, waving, s);
      this.atChild(kid, 0.9);
      this.pose(kid);
    }
    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  bye({ into: t, k }) {
    const hopping = clamp01((k - BEATS.bye.hop) / 0.08);
    for (const [kid, spot, seed, s] of [[this.jack, SPOTS.jackNear, 1, 1], [this.jill, SPOTS.jillNear, 2, -1]]) {
      this.at(kid, spot.x, spot.z, this.toChild(spot));
      if (hopping > 0 && hopping < 1) hop(kid, kid.pose, hopping, t, seed);
      else stand(kid, kid.pose, t, seed);
      wave(kid, kid.pose, t + seed * 0.3, during(t, 0.3, 999), s);
      this.atChild(kid);
      this.pose(kid);
    }
    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  /* ------------------------------------------------------------ frames -- */

  tick() {
    if (!this.jack || !this.jill) return;
    const into = stepSeconds();
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[index] ?? 'hello';
    // The spoken part of the step: after any walk to it.
    const walking = this.walks[index] || 0;
    const long = Math.max(2, (this.times[index] || 9) - walking);
    const t = into - walking;

    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    // Where the child watching is, in the land.
    this.el.sceneEl.camera.getWorldPosition(eyes);
    this.child.copy(eyes).applyMatrix4(this.undo);

    this.pail.visible = false;
    this.puddle.visible = false;
    this.stars.visible = false;
    this.drops.count = 0;
    this[act]({ into, t, k: clamp01(t / long), long, walk: walking });
    this.drops.instanceMatrix.needsUpdate = true;
  },
});

/** The pail's way down: when each leg of it begins (as a part of the fall) and how high it bounces on that leg. The last leg is a roll. */
const PAIL_LEGS = [[0, 0.5], [0.3, 0.42], [0.56, 0.24], [0.76, 0]];
/** How the pail lies when it has come to rest: on its side, its mouth to the child and a little up. */
const PAIL_LIES = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.3, 0.16, 1).normalize());
