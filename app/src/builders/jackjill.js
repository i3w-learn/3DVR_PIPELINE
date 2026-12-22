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
 * A tumble is a roll, not a fall. Jack trips, his feet caught and his arms
 * flung out, goes over once head over heels curled up, and lands on his seat
 * with a bump; Jill goes over and over sideways, lying straight, as a child
 * rolls down a grassy bank (curled up, her skirt made a ball of cloth), and
 * pushes herself up to sitting. Nothing is hurt or broken, and the next line
 * shows them both up and laughing.
 *
 * HOW THINGS MOVE (Manas, 22 December 2026: "it should be smooth"):
 *   - nothing starts or stops at a stroke: every pace is eased in and out,
 *     and what a child is doing as one line ends melts into the next line
 *     over `MELT` seconds (`frame`), so nothing jumps at a step change;
 *   - a child turns round with the feet stepping (`stepTurn`), and is never
 *     spun on the spot like a statue on a turntable;
 *   - a walk is worked out from how far the child has gone, begins and ends
 *     on a planted foot, and the hips ride one even wave (`stroll`), so the
 *     feet do not slide and there is no jolt at a footfall;
 *   - somebody waiting is alive: breathing, shifting, looking at what is
 *     going on (the clock for that, `life`, runs on from line to line);
 *   - the pail swings on its rope and in Jack's hand, the wheel turns with
 *     the rope, and a light wind moves the flowers, grass, bushes and trees
 *     (`breeze`).
 *
 * WHEN each thing happens is in jackjill-plan.js (`BEATS`), as parts of each
 * step's spoken time; the lesson tool hands this the steps' lengths. Where
 * the two are and how they stand is worked out from how far into the step it
 * is, so a paused lesson holds still and thirty headsets agree. Two things
 * only are remembered: how they stood as the last step ended (to melt out of
 * it), and where Jack's hand let go of the pail.
 */

import { BEATS, CLIMB, HILL, PAIL_BOUNCES, PAIL_REST, PATH, PATH_WIDE, SPOTS, STANDS, TUMBLE, WELL, along, heightAt } from './jackjill-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, lookAt, stand, walk } from './people-moves.js';
import { AT, between, grasp, graspAt, hipsOver, plant, still, strike } from './people-rig.js';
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

/** How far each kind of plant leans in the wind, in radians: flowers and grass nod, bushes stir, trees barely move. */
const SWAYS = { kitflowerred: 0.075, kitfloweryellow: 0.075, kitflowerpurple: 0.075, kitgrass: 0.09, kitbush: 0.022, kitbushlarge: 0.016, kittree: 0.011, kitoak: 0.009 };
const lean = new THREE.Matrix4();
const leant = new THREE.Matrix4();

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

  tick(time, delta) {
    // The land may be sliding past the child (travel.js). The sun does not: it stays where the light is.
    const land = this.el.parentNode?.object3D;
    if (!land || !this.sun) return;
    this.sun.position.copy(land.position).negate().add(this.sunWay);
    this.sun.lookAt(-land.position.x, 1.2 - land.position.y, -land.position.z);
    this.sun.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
    this.breeze(delta);
  },

  /**
   * A light wind over the hill: the flowers and the grass nod, the bushes
   * stir, and the trees lean a very little, each in its own time, as gusts
   * cross the land from the left. Without it nothing on the hill moved but
   * Jack and Jill, and a picture that is quite still looks painted on.
   *
   * The plants are stood by `planted` (cosyfarm.js), every one of a kind
   * drawn in one go from a list of where each stands. This keeps that list
   * as it was made, and each frame leans every plant about its own foot.
   * It stops while the lesson is paused.
   */
  breeze(delta) {
    // The plants arrive one model at a time: look for new ones now and then.
    this.blown ??= [];
    this.looked = (this.looked ?? 0) + 1;
    if (this.looked % 45 === 1) {
      for (const el of this.el.parentNode?.children ?? []) {
        const made = el.components?.planted;
        const group = el.getObject3D?.('planted');
        const sway = SWAYS[made?.data.model];
        if (!group || !sway || this.blown.some((plant) => plant.group === group)) continue;
        const spots = made.data.spots.split(',').map((spot) => spot.trim().split(/\s+/).map(Number)).filter((spot) => spot.length >= 2 && spot.every(Number.isFinite));
        const meshes = group.children.filter((mesh) => mesh.isInstancedMesh).map((mesh) => ({ mesh, stood: mesh.instanceMatrix.array.slice() }));
        this.blown.push({ group, sway, spots, meshes });
      }
    }

    const now = stepSeconds();
    if (now === this.blownAt) return;
    this.blownAt = now;
    this.wind = (this.wind ?? 0) + Math.min(delta || 0, 50) / 1000;

    for (const { sway, spots, meshes } of this.blown) {
      for (let i = 0; i < spots.length; i += 1) {
        const [x, z, , , y = 0] = spots[i];
        // Gusts cross the land; each plant also has a little way of its own.
        const gust = this.wind * 1.15 - x * 0.33 - z * 0.21;
        swung.set(sway * (0.55 * Math.sin(gust * 0.9 + i) + 0.25 * Math.sin(gust * 2.3 + i * 1.7)), 0, sway * (0.7 * Math.sin(gust) + 0.3 * Math.sin(gust * 2.7 + i * 2.3)));
        lean.makeRotationFromEuler(swung);
        // About the plant's own foot.
        a.set(x, y, z).applyMatrix4(lean);
        lean.setPosition(x - a.x, y - a.y, z - a.z);
        for (const { mesh, stood } of meshes) {
          leant.fromArray(stood, i * 16).premultiply(lean);
          leant.toArray(mesh.instanceMatrix.array, i * 16);
        }
      }
      for (const { mesh } of meshes) mesh.instanceMatrix.needsUpdate = true;
    }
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
/** From the hand that holds its handle down to the pail's middle. */
const PAIL_HANGS = PAIL.r + PAIL.tall / 2 - 0.02;
const DROPS = 44;
const GRAVITY = 6.5;

/** Seconds for what a child was doing as one step ended to melt into what the next begins with. */
const MELT = 0.45;
/** Seconds a child takes to turn round, the feet stepping. */
const TURN = 1;
/**
 * Where in a walk's round of two steps a child is as they set off and as they
 * stop: one foot under the body with the weight on it, the other just lifted
 * beside it. That is as near as a walk comes to standing still, so a walk
 * begun and ended there grows out of standing and settles back into it with
 * the feet where they were, and nothing slides.
 */
const STEP_OFF = 0.33;
/** How much longer a child's step is when hurrying up the hill ahead of the child watching: about a seventh. (Longer, and these short legs cannot reach the ground they are sent to.) */
const HURRY = 0.15;

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const axis = new THREE.Vector3();
const spin = new THREE.Quaternion();
const face = new THREE.Quaternion();
const lie = new THREE.Quaternion();
const tip = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const AHEAD = new THREE.Vector3(0, 0, 1);
const ropeFrom = new THREE.Vector3();
const ropeDir = new THREE.Vector3();
const grip = new THREE.Vector3();
const eyes = new THREE.Vector3();
const seen = new THREE.Vector3();
const hips = new THREE.Vector3();
const swung = new THREE.Euler();
const drop = new THREE.Object3D();

const facingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * smooth(k);
/** Up from nought and down again: a move that comes and goes. */
const bell = (k) => Math.sin(Math.PI * clamp01(k));
/** A height up the standing body, as the chest sees it (see `grasp` in people-rig.js). */
const upOf = (kid, y) => y - kid.rest[1] - kid.chestUp;
/**
 * How far a child has got (0 to 1), `x` of the way through the time, setting
 * off from rest and still going at the end: `pace` is how fast at the end, as
 * a part of the mean pace. What a child who is about to trip is doing.
 */
const settingOff = (x, pace) => { const k = clamp01(x); return 3 * k * k - 2 * k * k * k + (k * k * k - k * k) * pace; };

/**
 * Which way a way runs at a place along it. Measured over a child's step, so
 * that it turns evenly round a bend: a way is many short straight pieces, and
 * read piece by piece it turns in jerks, and so did the child on it.
 */
function heading(line, gone) {
  const from = along(line, Math.max(0, gone - 0.14)), to = along(line, Math.min(line.length, gone + 0.14));
  return Math.atan2(to.x - from.x, to.z - from.z);
}

const armWas = [0, 0, 0, 0];
/** After `grasp` or `graspAt` has put a hand in its place: `much` of the way there from how the arm was, each joint going the short way round. */
function partWay(p, s, much) {
  const arm = s > 0 ? AT.armR : AT.armL;
  const k = smooth(much);
  // The swing of an arm is written so that it goes up by the front: an arm straight up is half a turn forward, never half a turn back.
  let swing = p[arm];
  while (swing < -1.2) swing += TAU;
  while (swing >= TAU - 1.2) swing -= TAU;
  p[arm] = armWas[0] + (swing - armWas[0]) * k;
  for (let i = 1; i < 4; i += 1) {
    const d = p[arm + i] - armWas[i];
    p[arm + i] = armWas[i] + (i === 3 ? d : Math.atan2(Math.sin(d), Math.cos(d))) * k;
  }
}
const keepArm = (p, s) => { const arm = s > 0 ? AT.armR : AT.armL; for (let i = 0; i < 4; i += 1) armWas[i] = p[arm + i]; };

/**
 * A hand to a place measured from the chest (as `grasp`), `much` of the way.
 * `grasp` itself goes part of the way joint by joint, and an arm held up high
 * can be written two ways, a whole turn apart: between one frame and the next
 * it may pick the other, and the arm jumps. Here the joints go the short way.
 */
function armTo(kid, p, s, x, y, z, much = 1, elbowOut = 0.55) {
  if (much <= 0) return;
  keepArm(p, s);
  grasp(kid, p, s, x, y, z, 1, elbowOut);
  partWay(p, s, much);
}

/** A hand to a place measured from where the child stands (as `graspAt`), `much` of the way, the same way. */
function handTo(kid, p, s, x, y, z, much = 1) {
  if (much <= 0) return;
  keepArm(p, s);
  graspAt(kid, p, s, x, y, z, 1);
  partWay(p, s, much);
}

/* Where one foot of a walk is, `u` of the way through its own round (0: the heel lands). The same foot as the shared walk's (people-moves.js). Into `out`: [y, z, pitch]. */
function onHeel(size, out, angle, z) {
  out[0] = size.ankle * Math.cos(angle) + size.heel * Math.sin(angle);
  out[1] = z + size.heel * Math.cos(angle) - size.ankle * Math.sin(angle);
  out[2] = -angle;
}
function onBall(size, out, angle, z) {
  out[0] = size.ankle * Math.cos(angle) + size.ball * Math.sin(angle);
  out[1] = z + size.heel + size.ball + size.ankle * Math.sin(angle) - size.ball * Math.cos(angle);
  out[2] = angle;
}
function footfall(kid, gait, u, out) {
  const { size } = kid;
  const { stride, down } = gait;
  const mark0 = (down * stride) / 2 - size.heel * 0.6;
  const mark = mark0 - stride * u;
  const rock = down * 0.2, peel = down * 0.56;
  if (u < down) {
    if (u < rock) onHeel(size, out, gait.heel * (1 - smooth(u / rock)), mark);
    else if (u < peel) onHeel(size, out, 0, mark);
    else onBall(size, out, gait.toe * smooth((u - peel) / (down - peel)), mark);
    return out;
  }
  onBall(size, out, gait.toe, mark0 - stride * down);
  const y0 = out[0], z0 = out[1];
  onHeel(size, out, gait.heel, mark0);
  const y1 = out[0], z1 = out[1];
  const v = (u - down) / (1 - down);
  out[0] = y0 + (y1 - y0) * v + gait.clear * Math.sin(Math.PI * v) * (1 - 0.35 * v);
  out[1] = z0 + (z1 - z0) * v * v * (3 - 2 * v);
  out[2] = gait.toe + (-gait.heel - gait.toe) * smooth(v * 1.15);
  return out;
}
const footR = [0, 0, 0], footL = [0, 0, 0];
/** Where in a round of two steps the hips are lowest: just after a heel has landed, both feet down. */
const LOWEST = 0.06;

/**
 * Walking: the shared walk (people-moves.js), with the hips carried evenly.
 *
 * The shared walk sets the hips as high as the feet on the ground allow, and
 * takes no account of a foot until the moment it lands. So at every footfall
 * the hips dropped at a stroke to where the new foot let them be, and both
 * knees bent by fifteen or twenty degrees between one frame and the next: a
 * jolt at each step. Here the hips ride one even wave, down as each heel
 * lands and up over the standing leg, as a walking child's do. The wave is
 * the highest one that both legs can reach their places from all the way
 * round, so the feet are put down exactly where they were before.
 */
function stroll(kid, p, gone, gait, t, seed) {
  walk(kid, p, gone, gait, t, seed);
  const { hipWide, ankle, thigh, shin } = kid.size;
  const phase = gone / gait.stride - Math.floor(gone / gait.stride);
  const high = ankle + (thigh + shin) * 0.992;
  // How far down the hips must be at each part of a step for both feet to be in reach: `sunk` at the top of the wave, and `bob` more at the bottom.
  let sunk = 0, bob = 0;
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < 26; i += 1) {
      const u = LOWEST + (i / 26 - 0.5) * 0.5;
      const dip = Math.cos(TAU * (u - LOWEST)) ** 2;
      if ((dip < 0.3) !== (pass === 0)) continue;
      const v = u - Math.floor(u);
      footfall(kid, gait, v, footR);
      footfall(kid, gait, (v + 0.5) % 1, footL);
      const need = high - Math.min(hipsOver(kid, footR[0], footR[1]), hipsOver(kid, footL[0], footL[1]));
      if (pass === 0) sunk = Math.max(sunk, need);
      else bob = Math.max(bob, (need - sunk) / dip);
    }
  }
  footfall(kid, gait, phase, footR);
  footfall(kid, gait, (phase + 0.5) % 1, footL);
  p[AT.y] = high - sunk - bob * Math.cos(TAU * (phase - LOWEST)) ** 2 - kid.rest[1];
  plant(kid, p, 1, hipWide * 1.05, footR[0], footR[1], footR[2]);
  plant(kid, p, -1, -hipWide * 1.05, footL[0], footL[1], footL[2]);
  return p;
}

/**
 * A trip: the feet of the stride just walked (`stroll` left them in `footR`
 * and `footL`) stay where they caught, `back` metres behind by now, and the
 * body goes on over them. (Carried along with the body they slid over the
 * grass, and it was not a trip: the child glided.)
 */
function caught(kid, p, back) {
  const { hipWide } = kid.size;
  plant(kid, p, 1, hipWide * 1.05, footR[0], footR[1] - back, footR[2]);
  plant(kid, p, -1, -hipWide * 1.05, footL[0], footL[1] - back, footL[2]);
}

/** Both feet back on the ground where a standing child's are, after the hips were moved or leant. */
function refoot(kid, p, wide = 1.08) {
  const { hipWide, ankle } = kid.size;
  plant(kid, p, 1, hipWide * wide, ankle, 0);
  plant(kid, p, -1, -hipWide * wide, ankle, 0);
}

/**
 * Sitting on the grass with the legs out in front, leaning back on the hands:
 * how a child sits up after a tumble. (Cross-legged, as a class sits on its
 * mat, a skirt bunches up into a ball.) In a skirt the legs lie together.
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
  p[AT.head + 1] = 0.08 * Math.sin(t * 0.47 + seed * 3);
  for (let s = 1; s >= -1; s -= 2) {
    const l = s > 0 ? AT.legR : AT.legL;
    // One knee a little higher than the other.
    const up = s > 0 && !kid.skirt ? 0.1 : 0;
    p[l] = 1.42 + up; p[l + 1] = kid.skirt ? 0.03 : 0.13; p[l + 2] = 0; p[l + 3] = 0.3 + up * 2.4; p[l + 4] = -0.35;
    // A hand on the grass each side, a little behind.
    graspAt(kid, p, s, s * 0.2 * h, 0.02 * h, -0.07 * h);
  }
  return p;
}

/** Curled into a ball: knees to the chest, arms round them, chin down. What goes head over heels. `open` (0 to 1): the legs let go a little. */
function tuck(kid, p, open = 0) {
  still(p);
  const { h, hipY } = kid.size;
  p[AT.y] = (kid.size.seat ?? h * 0.082) - hipY;
  p[AT.lean] = 0.35;
  p[AT.chest] = 0.55 - 0.15 * open;
  p[AT.head] = 0.5 - 0.2 * open;
  for (let s = 1; s >= -1; s -= 2) {
    const l = s > 0 ? AT.legR : AT.legL;
    p[l] = 2.05 - 0.35 * open; p[l + 1] = 0.12 + 0.1 * open; p[l + 2] = 0; p[l + 3] = 2.2 - 1.0 * open; p[l + 4] = 0.2;
    const arm = s > 0 ? AT.armR : AT.armL;
    p[arm] = 1.25 + 0.3 * open; p[arm + 1] = 0.05 + 0.5 * open; p[arm + 2] = 0.5 * (1 - open); p[arm + 3] = 1.1 - 0.5 * open;
  }
  return p;
}

/**
 * Lying straight, the arms folded on the chest and the chin down: what rolls
 * down a hill sideways, over and over, as children do on a grassy bank. `round`
 * is how far over she has rolled, in radians: the legs go a little as she turns.
 */
function lying(kid, p, round) {
  still(p);
  const { h, shoulderY } = kid.size;
  const go = Math.sin(round);
  p[AT.lean] = 0.06;
  p[AT.chest] = 0.22;
  p[AT.head] = 0.3;
  for (let s = 1; s >= -1; s -= 2) {
    const l = s > 0 ? AT.legR : AT.legL;
    p[l] = 0.2 + 0.09 * s * go; p[l + 1] = 0.02; p[l + 2] = 0; p[l + 3] = 0.34 - 0.1 * s * go; p[l + 4] = 0.45;
    grasp(kid, p, s, s * h * 0.04, upOf(kid, shoulderY - h * 0.07), h * 0.115, 1, 0.9);
  }
  return p;
}

/**
 * A wave with the forearm, the elbow bent: the hand goes from side to side
 * beside the head. (A wave with the arm at full stretch reaches the end of
 * the arm at every swing, and the elbow snaps straight each time.) Laid over
 * whatever the pose is, `much` of the way.
 */
function greet(kid, p, t, much = 1, s = 1) {
  if (much <= 0) return p;
  const { h, shoulderY } = kid.size;
  const to = Math.sin(t * 8.2);
  armTo(kid, p, s, s * h * (0.2 + 0.055 * to), upOf(kid, shoulderY + h * 0.12), h * 0.1, much, 1.1);
  p[AT.chest + 2] += -s * 0.05 * smooth(much);
  return p;
}

/** How far up the arms are, `part` of the way through a jump: they follow the body up and come down after it lands. */
const armsUp = (part) => smooth((part - 0.04) / 0.46) * (1 - smooth((part - 0.64) / 0.36));

/**
 * A jump for joy, `part` of the way through it (0 to 1): down into the knees
 * with the arms going back, up off the ground with the arms thrown up, down
 * into the knees again on landing, and up straight. Every part of it starts
 * from where the one before it stopped: nothing in it is switched on.
 */
function jump(kid, p, part, t, seed, high = 0.1) {
  stand(kid, p, t, seed);
  if (part <= 0 || part >= 1) return p;
  const { h, hipWide, ankle, shoulderY } = kid.size;
  const reach = kid.size.upperArm + kid.size.foreArm;
  const down = part / 0.3, flight = (part - 0.3) / 0.4, landed = (part - 0.7) / 0.3;
  // Slowly down and quickly up; and the same the other way round on landing.
  const crouch = part < 0.3 ? 6.75 * down * down * (1 - down) : part > 0.7 ? 5.2 * landed * (1 - landed) ** 2 : 0;
  const air = part > 0.3 && part < 0.7 ? 4 * flight * (1 - flight) : 0;
  const lift = high * h * air;
  const up = armsUp(part);

  // The back bends and unbends with the knees, but gently at both ends: the legs push off at a stroke, the back does not.
  const bend = part < 0.3 ? Math.sin(Math.PI * down ** 1.6) ** 2 : part > 0.7 ? 0.77 * Math.sin(Math.PI * (1 - landed) ** 1.6) ** 2 : 0;
  const arch = Math.sin(Math.PI * clamp01(flight)) ** 2;

  p[AT.y] += -0.055 * h * crouch + lift;
  p[AT.lean] += 0.14 * bend - 0.05 * arch;
  p[AT.chest] += 0.08 * bend;
  p[AT.head] += -0.1 * bend - 0.12 * arch;
  for (let s = 1; s >= -1; s -= 2) {
    const arm = s > 0 ? AT.armR : AT.armL;
    p[arm] += -0.55 * bend * (1 - up);
    p[arm + 3] += 0.3 * bend * (1 - up);
    // Thrown up, and not quite to the arm's full length: at full stretch the elbow snaps straight.
    armTo(kid, p, s, s * reach * 0.4, upOf(kid, shoulderY + reach * 0.76), reach * 0.14, up);
    plant(kid, p, s, s * hipWide * 1.08, ankle + lift * 0.82, 0, 0.55 * air);
  }
  return p;
}

/** The steps of a turn: which foot (1: the one on the side turned to), from when to when it is in the air, and how far round it stands before and after. */
const TURN_FOUR = [[1, 0, 0.3, 0, 0.5], [-1, 0.2, 0.5, 0, 0.75], [1, 0.45, 0.75, 0.5, 1], [-1, 0.7, 0.96, 0.75, 1]];
const TURN_TWO = [[1, 0, 0.55, 0, 1], [-1, 0.4, 0.96, 0, 1]];

/**
 * Turning round on the spot as people do: the feet step round one after the
 * other, each staying where it was put until it is lifted again, and the body
 * turns over them, the head going first. `part` is how far through the turn
 * (0 to 1). Fills `p`, and answers which way the child faces now.
 *
 * (Before this a child was spun round like a statue on a turntable, the feet
 * sliding over the grass.)
 */
function stepTurn(kid, p, t, seed, from, to, part) {
  stand(kid, p, t, seed);
  const round = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  if (part <= 0) return from;
  if (part >= 1 || Math.abs(round) < 0.06) return from + round * smooth(part);

  const u = smooth(part);
  const { h, hipWide, ankle } = kid.size;
  const lead = round > 0 ? 1 : -1;
  const steps = Math.abs(round) > 1.3 ? TURN_FOUR : TURN_TWO;
  const dip = Math.sin(Math.PI * part);
  p[AT.y] -= 0.014 * h * dip;
  p[AT.head + 1] += Math.max(-0.5, Math.min(0.5, round * 0.22)) * dip;
  p[AT.chest + 1] += Math.max(-0.2, Math.min(0.2, round * 0.1)) * dip;
  for (let s = 1; s >= -1; s -= 2) {
    let stood = 0, lift = 0;
    for (const [who, begins, ends, before, after] of steps) {
      if (who * lead !== s || u < begins) continue;
      const v = clamp01((u - begins) / (ends - begins));
      stood = before + (after - before) * smooth(v);
      lift = v < 1 ? Math.sin(Math.PI * v) : 0;
    }
    // How far round this foot stands from where the body faces: it is on the ground there, a little out from the middle.
    const off = (stood - u) * round;
    const wide = hipWide * 1.08;
    plant(kid, p, s, s * wide * Math.cos(off), ankle + lift * 0.045 * h, -s * wide * Math.sin(off), 0.3 * lift);
    p[(s > 0 ? AT.legR : AT.legL) + 2] = s * off;
  }
  return from + round * u;
}

/**
 * Getting up off the grass, `x` of the way (0 sitting, 1 standing): the feet
 * are drawn in under the knees, the hands push off the grass, the hips come
 * forward over the feet and then up, and the back straightens last. From the
 * moment the feet are under the knees they stay exactly where they are.
 * `back` is how far behind the standing place the child sat, in metres: the
 * place stood on is where the feet were drawn in to.
 *
 * (Before this the sitting pose was slid into the standing one, number by
 * number: the child rose like a lift, feet skating in.)
 */
function getUp(kid, p, x, t, seed, back) {
  const [sitting, rising] = kid.spare;
  sitUp(kid, sitting, t, seed);
  sitting[AT.z] -= back;
  if (x <= 0) { p.set(sitting); return p; }

  const { h, hipY, hipWide, ankle } = kid.size;
  const seat = kid.size.seat ?? h * 0.082;
  const q = clamp01((x - 0.25) / 0.75);
  const over = smooth(q / 0.5);
  // In a skirt the hips come up as they come forward: a deep squat gathers the skirt into a ball.
  const late = kid.skirt ? 0.06 : 0.28;
  const lift = smooth((q - late) / (1 - late));
  const fold = bell(0.15 + 0.85 * q);

  still(rising);
  rising[AT.z] = -back * (1 - over);
  rising[AT.y] = lerp(seat + 0.03 * h - hipY, -0.012 * h, lift);
  rising[AT.lean] = (kid.skirt ? 0.5 : 0.62) * fold;
  rising[AT.chest] = 0.22 * fold;
  rising[AT.head] = -0.4 * fold;
  // The hands push off the grass beside where the child sat; then out in front for balance; then down.
  const press = 1 - smooth((q - 0.15) / 0.3);
  for (let s = 1; s >= -1; s -= 2) {
    const arm = s > 0 ? AT.armR : AT.armL;
    rising[arm] = 0.55 * fold * (1 - press); rising[arm + 1] = 0.1 + 0.25 * fold * (1 - press); rising[arm + 3] = 0.2 + 0.4 * fold;
    handTo(kid, rising, s, s * 0.21 * h, 0.03 * h, -back * 0.8, press);
    plant(kid, rising, s, s * hipWide * lerp(1.5, 1.08, lift), ankle, 0);
  }

  between(p, sitting, rising, x / 0.3);
  if (x > 0.8) {
    stand(kid, sitting, t, seed);
    between(p, p, sitting, (x - 0.8) / 0.2);
  }
  return p;
}

/**
 * How a tumble goes: how far down the way the child has got, and how far
 * round they have turned, at each part of its time. Worked out once.
 *
 * The child comes into it at the pace they tripped at (`start`, as a part of
 * the tumble's mean pace), is slowest as they go over, picks up down the
 * steep part and slows to a stop at the bottom: no sudden start, no sudden
 * stop. The turning goes at the pace of the going, as a thing rolling over
 * the ground does and a wheel spun in the air does not; it begins at `from`
 * and is done by `to` (parts of the time), and what is left is a slide to
 * rest.
 */
function course(start, from, to) {
  const N = 240;
  const gone = new Float32Array(N + 1), turned = new Float32Array(N + 1);
  const carried = (u) => 1 - smooth(u / 0.22);
  const downhill = (u) => smooth((u - 0.06) / 0.3) * (1 - smooth((u - 0.5) / 0.5));
  const turning = (u) => smooth((u - from) / 0.13) * (1 - smooth((u - to) / 0.13));
  let first = 0, rest = 0;
  for (let i = 0; i < N; i += 1) { first += carried((i + 0.5) / N) / N; rest += downhill((i + 0.5) / N) / N; }
  const before = Math.min(start, 0.6 / first);
  const much = (1 - before * first) / rest;
  for (let i = 0; i < N; i += 1) {
    const u = (i + 0.5) / N;
    const pace = before * carried(u) + much * downhill(u);
    gone[i + 1] = gone[i] + pace / N;
    turned[i + 1] = turned[i] + (pace * turning(u)) / N;
  }
  const read = (list, u) => {
    const at = clamp01(u) * N, i = Math.min(N - 1, Math.floor(at));
    return (list[i] + (list[i + 1] - list[i]) * (at - i)) / list[N];
  };
  return { gone: (u) => read(gone, u), turned: (u) => read(turned, u) };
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
    /** A clock that never jumps: it goes on from step to step, and stands still while the lesson is paused. Breathing and swaying are counted on it. */
    this.life = 0;
    /** The frame before this one: which step, and how far into it. */
    this.last = { index: -1, into: 0 };
    /** How far the pose a step ended in has melted into the new step's (1: wholly), and when in the step the melting began. */
    this.melted = 1;
    this.meltFrom = 0;
    this.pailWas = { on: false, at: new THREE.Vector3(), turn: new THREE.Quaternion() };
    this.pailLeft = { known: false, at: new THREE.Vector3(), turn: new THREE.Quaternion() };
    this.el.setObject3D('life', this.root);

    this.makePail();
    this.makeRope();
    this.makeStars();
    this.makeWater();

    fetchModels(this.el.sceneEl, ['boy', 'girl']).then((models) => {
      if (this.left) return;
      this.jack = person(models, { kind: 'boy', height: TALL.jack, tone: 0, own: { top: '#f0322b', bottom: '#2c62c9' }, wear: { shirt: '#f0322b', shorts: '#2c62c9' } }, true);
      this.jill = person(models, { kind: 'girl', height: TALL.jill, tone: 0, own: { top: '#ffd21f', bottom: '#ff7a1f' }, wear: { frock: '#ffd21f' } }, true);
      this.jill.skirt = true;
      for (const kid of [this.jack, this.jill]) {
        kid.gait = gaitOf(kid, { bounce: 0.7 });
        /** The same walk with a longer step, for hurrying. */
        kid.hurry = { ...kid.gait };
        /** What the child was doing when the step before this one ended. */
        kid.was = { on: false, pose: new Float32Array(kid.pose.length), at: new THREE.Vector3(), turn: new THREE.Quaternion() };
        kid.bones.head.scale.setScalar(HEAD);
        kid.mesh.frustumCulled = false;
        this.root.add(kid.mesh);
      }
      this.rehearse();
      this.el.setObject3D('life', this.root);
    });
  },

  /** The walk the two use (kept here so that a measuring tool can try it at other lengths of step). */
  stroll,

  remove() {
    this.left = true;
    this.jack?.free();
    this.jill?.free();
    this.el.removeObject3D('life');
  },

  /**
   * What can be worked out before anything moves, from the steps' lengths:
   * how fast the two go up the hill at each moment, how each tumble goes, and
   * where they stand once they are up again.
   */
  rehearse() {
    const { jack, jill } = this;
    const spoken = (act) => {
      const i = this.acts.indexOf(act);
      return Math.max(2, (this.times[i] || 9) - (this.walks[i] || 0));
    };
    const apart = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

    // Up the hill. One pace for both, so they stay side by side: quick while the child walks behind them, slower up
    // the steep top; each slows to a stop at their own place.
    {
      const i = this.acts.indexOf('up');
      const walking = this.walks[i] || 0, long = spoken('up');
      const DT = 1 / 60;
      const sets = 0.45, gets = 0.7, eases = Math.max(sets + gets, walking - 0.5), over = 1.4;
      const quick = (t) => smooth((t - sets) / gets) * (1 - smooth((t - eases) / over));
      const slow = (t) => smooth((t - eases) / over);
      const there = walking + Math.max(1.2, BEATS.up.arrive * long) - 0.45;
      let q1 = 0, s1 = 0, q2 = 0, s2 = 0;
      for (let t = DT / 2; t < there; t += DT) {
        if (t < walking) { q1 += quick(t) * DT; s1 += slow(t) * DT; }
        q2 += quick(t) * DT; s2 += slow(t) * DT;
      }
      const far = Math.max(CLIMB.jack.length, CLIMB.jill.length);
      let fast = 1.3, easy = 0.6;
      const det = q1 * s2 - q2 * s1;
      if (walking > 1 && Math.abs(det) > 1e-6) {
        fast = (CLIMB.ahead * s2 - far * s1) / det;
        easy = (q1 * far - q2 * CLIMB.ahead) / det;
      } else {
        fast = easy = far / Math.max(1, q2 + s2);
      }
      easy = Math.max(0.3, easy);
      fast = Math.max(easy, fast);
      const n = Math.ceil((walking + long + 1) / DT);
      const table = (kid, line) => {
        const gone = new Float32Array(n + 1), steps = new Float32Array(n + 1), pace = new Float32Array(n + 1);
        let arrived = n * DT;
        steps[0] = STEP_OFF;
        for (let k = 0; k < n; k += 1) {
          const t = (k + 0.5) * DT;
          const left = Math.max(0, line.length - gone[k]);
          // Slowing to a stop over the last steps.
          // (The last hair's breadth is taken in one go, or the stop would never quite come.)
          const v = left < 0.002 ? left / DT : Math.min(fast * quick(t) + easy * slow(t), Math.sqrt(2 * 0.9 * left) + 0.015);
          gone[k + 1] = Math.min(line.length, gone[k] + v * DT);
          // A longer step when hurrying: a child trots, and does not patter.
          steps[k + 1] = steps[k] + (v * DT) / (kid.gait.stride * (1 + HURRY * smooth((v - 0.7) / 0.8)));
          pace[k + 1] = v;
          if (line.length - gone[k + 1] < 1e-4 && arrived === n * DT) arrived = (k + 1) * DT;
        }
        // The steps are made a hair longer or shorter, so that the last of them ends as the first began: on a planted foot.
        const walked = steps[n] - STEP_OFF;
        const fit = walked > 0.5 ? (Math.round(walked * 2) / 2) / walked : 1;
        for (let k = 0; k <= n; k += 1) steps[k] = STEP_OFF + (steps[k] - STEP_OFF) * fit;
        const read = (list, t) => {
          const at = Math.max(0, Math.min(n, t / DT)), k = Math.min(n - 1, Math.floor(at));
          return list[k] + (list[k + 1] - list[k]) * (at - k);
        };
        return { arrived, fit, gone: (t) => read(gone, t), steps: (t) => read(steps, t), pace: (t) => read(pace, t) };
      };
      this.climb = { jack: table(jack, CLIMB.jack), jill: table(jill, CLIMB.jill) };
    }

    // The tumbles: how far each child walks or runs to the edge, how fast they are going as they trip, and how they go down.
    const tumbleOf = (act, from, line, tripAt) => {
      const B = BEATS[act], long = spoken(act);
      const far = apart(from, line.pts[0]);
      const before = Math.max(0.3, B.trip * long), down = Math.max(0.8, (B.land - B.trip) * long);
      const pace = Math.min(2.4, (tripAt * before) / far);
      return { far, pace, seconds: down, entry: ((far * pace) / before) * (down / line.length) };
    };
    const fall = tumbleOf('fell', SPOTS.jackWell, TUMBLE.jack, 1);
    this.fall = { ...fall, course: course(fall.entry, 0.1, 0.68) };
    const after = tumbleOf('tumble', SPOTS.jillWell, TUMBLE.jill, 0.9);
    this.after = { ...after, course: course(after.entry, 0.13, 0.6) };

    // Where they sit after the tumble, and where they stand once they are up: a short step nearer the child, where the feet were drawn in to.
    const child = { x: STANDS.up[0], z: STANDS.up[2] };
    const place = (kid, spot) => {
      const facing = facingTo(spot, child), back = 0.2 * kid.size.h;
      return { spot, facing, back, x: spot.x + Math.sin(facing) * back, z: spot.z + Math.cos(facing) * back };
    };
    this.near = { jack: place(jack, SPOTS.jackNear), jill: place(jill, SPOTS.jillNear) };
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

  /**
   * The rope hanging `long` metres from the wheel, and its other end from the
   * wheel to the peg on the post, or `held` of the way from the peg to a hand.
   * The hanging end is never dead still: it sways a very little.
   */
  ropeTo(long, hand = null, held = 1) {
    // Down into the well from the wheel's right side; the end Jack pulls comes off its left, towards him.
    this.rope.position.set(WHEEL.x + WHEEL.r * 0.2, WHEEL.y, WHEEL.z);
    this.rope.rotation.set(0.02 * Math.sin(this.life * 2.1), 0, 0.025 * Math.sin(this.life * 1.7 + 1));
    this.rope.scale.set(1, long, 1);
    this.wheel.rotation.set(0, 0, long / WHEEL.r);
    const from = ropeFrom.set(WHEEL.x - WHEEL.r, WHEEL.y, WHEEL.z);
    const to = a.set(WELL.x - WELL.posts, WELL_Y + 1.02, WELL.z + 0.14);
    if (hand) to.lerp(hand, smooth(held));
    const d = ropeDir.copy(to).sub(from);
    this.pull.position.copy(from);
    this.pull.scale.set(1, Math.max(0.01, d.length()), 1);
    this.pull.quaternion.setFromUnitVectors(UP, d.normalize().negate());
  },

  /** Where the pail's middle is when it hangs still from the rope `long` metres down. */
  hook(long, out) { return out.set(WHEEL.x + WHEEL.r * 0.2, WHEEL.y - long - PAIL.r - PAIL.tall / 2 + 0.02, WHEEL.z); },

  /** How full the pail looks: the water in it sinks away as it is spilt. */
  fill(much) {
    const k = clamp01(much);
    this.water.visible = k > 0.02;
    this.water.scale.set(0.5 + 0.5 * k, 0.8 * k, 0.5 + 0.5 * k);
    this.water.position.y = PAIL.tall / 2 - 0.02 - 0.12 * (1 - k);
  },

  /** The pail hanging on the rope, the rope and the pail swinging together from the wheel, `swing` radians to each side. */
  pailOnRope(long, full, swing = 0.03) {
    swung.set(swing * Math.sin(this.life * 3.3), 0, swing * 0.7 * Math.sin(this.life * 2.7 + 1));
    this.rope.rotation.copy(swung);
    b.set(0, -long - PAIL.r - PAIL.tall / 2 + 0.02, 0).applyEuler(swung);
    this.pail.visible = true;
    this.pail.position.set(WHEEL.x + WHEEL.r * 0.2 + b.x, WHEEL.y + b.y, WHEEL.z + b.z);
    this.pail.rotation.set(swung.x * 1.3, 0, swung.z * 1.3);
    this.handle.rotation.set(0, 0, 0);
    this.fill(full ? 1 : 0);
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
    kid.facing = facing;
  },

  /** Turn a child's head to a place in the land. */
  gaze(kid, x, y, z, much = 1) {
    const p = kid.pose, at = kid.mesh.position, f = kid.facing;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(f) - dz * Math.sin(f), dx * Math.sin(f) + dz * Math.cos(f), y - (at.y + kid.size.h * 0.9 + p[AT.y]), much);
  },

  /** The head turned to a place `mix` of the way from one place to another: eyes that move from one thing to the next, and do not flick. */
  gazeFrom(kid, one, other, mix, much = 1) {
    const p = kid.pose, nod = p[AT.head], turn = p[AT.head + 1];
    seen.copy(other);
    this.gaze(kid, one.x, one.y, one.z, much);
    const nodOne = p[AT.head], turnOne = p[AT.head + 1];
    p[AT.head] = nod; p[AT.head + 1] = turn;
    this.gaze(kid, seen.x, seen.y, seen.z, much);
    const k = smooth(mix);
    p[AT.head] = nodOne + (p[AT.head] - nodOne) * k;
    p[AT.head + 1] = turnOne + (p[AT.head + 1] - turnOne) * k;
  },

  atChild(kid, much = 1) { this.gaze(kid, this.child.x, this.child.y, this.child.z, much); },

  /** Which way a child at a place turns to face the child watching. */
  toChild(from) { return Math.atan2(this.child.x - from.x, this.child.z - from.z); },

  /** A hand at a place in the land. */
  reach(kid, s, x, y, z, much = 1) {
    if (much <= 0) return;
    const at = kid.mesh.position, f = kid.facing;
    const dx = x - at.x, dz = z - at.z;
    handTo(kid, kid.pose, s, dx * Math.cos(f) - dz * Math.sin(f), y - at.y, dx * Math.sin(f) + dz * Math.cos(f), much);
  },

  /**
   * Put a child in the pose worked out for them. For the first moments of a
   * step, what they were doing as the step before ended melts into it: no
   * pose is ever cut to.
   */
  pose(kid) {
    const was = kid.was;
    if (this.melted < 1 && was.on) {
      const k = this.melted, p = kid.pose;
      for (let i = 0; i < p.length; i += 1) p[i] = was.pose[i] + (p[i] - was.pose[i]) * k;
      kid.mesh.position.lerpVectors(was.at, c.copy(kid.mesh.position), k);
      kid.mesh.quaternion.copy(spin.copy(was.turn).slerp(kid.mesh.quaternion, k));
    }
    strike(kid);
    kid.mesh.updateWorldMatrix(true, true);
  },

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

  /** Where a child's chest is, in the land (after `pose`): what somebody watching them tumble follows with their eyes. */
  middle(kid, out) {
    return out.setFromMatrixPosition(kid.bones.chest.matrixWorld).applyMatrix4(this.undo);
  },

  /** The pail in a child's hand, by its handle (after `pose`), swinging `swing` radians. */
  pailInHand(kid, s, full, swing = 0) {
    this.hand(kid, s, a);
    // Which way the child faces, read off the child as they stand now (melting out of the last step, that is not where the step put them).
    b.copy(AHEAD).applyQuaternion(kid.mesh.quaternion);
    const f = Math.atan2(b.x, b.z);
    this.pail.visible = true;
    // It swings forwards and back, as the arm does.
    this.pail.rotation.set(0, f, 0);
    this.pail.rotateX(swing);
    this.pail.position.set(a.x - Math.sin(f) * Math.sin(swing) * PAIL_HANGS, a.y - Math.cos(swing) * PAIL_HANGS, a.z - Math.cos(f) * Math.sin(swing) * PAIL_HANGS);
    this.handle.rotation.set(0, 0, 0);
    this.fill(full ? 1 : 0);
  },

  /** The pail on its side on the grass where it came to rest, its mouth to the child, empty; and the puddle before it. */
  pailSpilt(much = 1) {
    this.pail.visible = true;
    this.pail.quaternion.copy(PAIL_LIES);
    this.pail.position.set(PAIL_REST.x, heightAt(PAIL_REST.x, PAIL_REST.z) + PAIL.r * 0.9, PAIL_REST.z);
    this.handle.rotation.set(-1.25, 0, 0);
    this.fill(0);
    this.puddle.visible = much > 0.01;
    this.puddle.scale.set(1.25 * smooth(much), 0.8 * smooth(much), 1);
  },

  /**
   * A child hurrying from a place to the top of their tumble, `x` of the way
   * through the time for it: setting off gently, the first step growing out
   * of standing, turning as they go, and still going as they get there.
   * Answers how far they have walked.
   */
  hurries(kid, from, line, x, going, t, seed, facing) {
    const to = line.pts[0];
    const part = settingOff(x, going.pace);
    const gone = going.far * part;
    // Round to the way they are walking, and from that to the way the path goes down.
    const yaw = turnTo(turnTo(facing, facingTo(from, to), x / 0.4), heading(line, 0), (x - 0.5) / 0.5);
    this.at(kid, lerp(from.x, to.x, part), lerp(from.z, to.z, part), yaw);
    const [standing, walking] = kid.spare;
    stand(kid, standing, t, seed);
    stroll(kid, walking, STEP_OFF * kid.gait.stride + gone, kid.gait, t, seed);
    between(kid.pose, standing, walking, gone / 0.1);
    return gone;
  },

  /**
   * Jack's tumble, `u` of the way through (0 to 1): one roll, head over
   * heels. He pitches forward out of the stride he tripped in, arms flung
   * out; curls up as he goes over; rolls down the path at the pace he is
   * turning, as a ball does; lands on his seat with a bump, legs shooting out
   * in front; rocks, and is still, facing the child.
   */
  headOverHeels(kid, line, u, going, t, seed, facing) {
    const h = kid.size.h;
    const centre = h * 0.25;
    const gone = going.course.gone(u) * line.length;
    const w = along(line, gone);
    const over = going.course.turned(u);
    const angle = over * TAU;

    const [one, other] = kid.spare;
    if (u < 0.45) {
      // The stride he tripped in: the body pitches on over the feet, the arms fly out and the head comes up.
      stroll(kid, one, STEP_OFF * kid.gait.stride + going.far, kid.gait, t, seed);
      one[AT.armL] *= 0.55;
      const trip = smooth(u / 0.1);
      one[AT.lean] += 0.5 * trip;
      one[AT.head] -= 0.3 * trip;
      for (let s = 1; s >= -1; s -= 2) {
        const arm = s > 0 ? AT.armR : AT.armL;
        one[arm] += (1.2 - one[arm]) * trip; one[arm + 1] += 0.45 * trip; one[arm + 3] += (0.25 - one[arm + 3]) * trip;
      }
      caught(kid, one, Math.min(0.3, gone));
      between(kid.pose, one, tuck(kid, other), (u - 0.09) / 0.17);
    } else {
      // Tight as he goes over; the legs let go as he comes round; and out of it sitting up.
      between(kid.pose, tuck(kid, one, bell((over - 0.55) / 0.45) * 0.6), sitUp(kid, other, t, seed), (u - 0.72) / 0.18);
      // Rocking back and forward on his seat as he lands, less each time.
      const sat = Math.max(0, (u - 0.82) / 0.18);
      kid.pose[AT.lean] += 0.2 * Math.exp(-4 * sat) * Math.sin(11 * sat) * smooth((u - 0.76) / 0.06) * (1 - smooth((u - 0.9) / 0.1));
    }

    // Where the ball is: on the slope, its middle `centre` above the ground, rising a little as it goes over, and bumping twice as it lands.
    const landed = clamp01((u - 0.78) / 0.2);
    const bump = 0.045 * h * Math.abs(Math.sin(Math.PI * 2 * landed)) * (1 - landed);
    const y = heightAt(w.x, w.z) + centre + Math.abs(Math.sin(angle)) * 0.09 * h * bell(over) + bump;
    const yaw = turnTo(heading(line, gone), facing, (u - 0.5) / 0.38);
    axis.set(Math.cos(yaw), 0, -Math.sin(yaw));
    spin.setFromAxisAngle(axis, angle);
    face.setFromAxisAngle(UP, yaw);
    kid.mesh.visible = true;
    kid.mesh.quaternion.copy(spin).multiply(face);
    // The feet are the figure's origin; the middle of the ball is `centre` above them.
    a.set(0, centre, 0).applyQuaternion(kid.mesh.quaternion);
    kid.mesh.position.set(w.x - a.x, y - a.y, w.z - a.z);
  },

  /**
   * Jill's tumble, `u` of the way through: over and over sideways down the
   * path, as a child rolls down a grassy bank. She stumbles out of her run,
   * goes down onto her side, rolls like a log with her arms folded (so her
   * skirt lies straight, and she is seen as a girl all the way down, not as a
   * ball of cloth), slows, and pushes herself up to sitting beside Jack.
   */
  overAndOver(kid, line, u, going, t, seed, facing) {
    const h = kid.size.h;
    const gone = going.course.gone(u) * line.length;
    const w = along(line, gone);
    const round = going.course.turned(u) * TAU * 2;
    const down = smooth((u - 0.04) / 0.18);
    // Up to sitting takes her a good second: she has stopped rolling before she pushes herself up.
    const up = smooth((u - 0.64) / 0.34);
    const flat = down * (1 - up);

    const p = kid.pose;
    const [one, other] = kid.spare;
    if (u < 0.5) {
      stroll(kid, one, STEP_OFF * kid.gait.stride + going.far, kid.gait, t, seed);
      const trip = smooth(u / 0.08);
      one[AT.lean] += 0.3 * trip;
      for (let s = 1; s >= -1; s -= 2) {
        const arm = s > 0 ? AT.armR : AT.armL;
        one[arm] += (0.7 - one[arm]) * trip; one[arm + 1] += 0.8 * trip;
      }
      caught(kid, one, Math.min(0.25, gone));
      between(p, one, lying(kid, other, round), (u - 0.07) / 0.16);
      // Head and shoulders go first into the fall.
      p[AT.chest + 2] += 0.3 * bell(down);
      p[AT.head + 2] += 0.2 * bell(down);
    } else {
      between(p, lying(kid, one, round), sitUp(kid, other, t, seed), (u - 0.64) / 0.34);
      // And come up first out of it, pushed up by the arm on the grass.
      p[AT.chest + 2] -= 0.35 * bell(up);
      p[AT.head + 2] -= 0.2 * bell(up);
      const sat = Math.max(0, (u - 0.92) / 0.08);
      p[AT.tilt] += 0.1 * Math.sin(9 * sat) * (1 - sat) * smooth((u - 0.9) / 0.03);
    }

    // Which way she lies: turned to the way the path goes, tipped over onto her side, and rolled about her own length.
    const yaw = turnTo(heading(line, gone), facing, (u - 0.55) / 0.35);
    face.setFromAxisAngle(UP, yaw);
    const tipped = flat * Math.PI / 2;
    tip.setFromAxisAngle(AHEAD, tipped);
    spin.setFromAxisAngle(UP, -round);
    kid.mesh.visible = true;
    kid.mesh.quaternion.copy(face).multiply(tip).multiply(spin);

    // Where her hips are: over her feet as she stands or sits, and on the grass in the middle of the path as she rolls, bumping a little.
    const high = Math.max(0.09 * h, kid.rest[1] + p[AT.y]);
    const low = 0.09 * h + 0.03 * h * Math.abs(Math.sin(round)) * bell((u - 0.2) / 0.6);
    a.set(p[AT.x] * (1 - flat), 0, p[AT.z] * (1 - flat)).applyQuaternion(face);
    a.x += w.x; a.z += w.z;
    // She goes over about her feet, as anything standing falls: so they stay on the grass until she is down.
    a.y = heightAt(w.x, w.z) + low + (high - low) * Math.cos(tipped);
    hips.set(kid.rest[0] + p[AT.x], kid.rest[1] + p[AT.y], kid.rest[2] + p[AT.z]).applyQuaternion(kid.mesh.quaternion);
    kid.mesh.position.copy(a).sub(hips);
  },

  /** Sitting where a tumble ended, facing the child. */
  sitAt(kid, where, t, seed) {
    this.at(kid, where.spot.x, where.spot.z, where.facing);
    sitUp(kid, kid.pose, t, seed);
  },

  /** Both hands to the head, rubbing it: "ow". */
  holdHead(kid, t, much) {
    const h = kid.size.h;
    for (const s of [1, -1]) handTo(kid, kid.pose, s, s * (0.085 + 0.012 * Math.sin(t * 7 + s)) * h, h * 0.535 + 0.01 * h * Math.cos(t * 7), 0.03 * h, much);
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

  /* ------------------------------------------------------- the lines -- */

  hello({ t, k, life }) {
    const { jack, jill } = this;
    const B = BEATS.hello;
    const show = during(k, B.show[0], B.show[1], 0.06);

    this.at(jack, SPOTS.jackFoot.x, SPOTS.jackFoot.z, this.toChild(SPOTS.jackFoot));
    stand(jack, jack.pose, life, 1);
    greet(jack, jack.pose, life, during(t, 0.4, 1e9) * (1 - show * 0.5), 1);
    // The pail held up for the child to see.
    this.reach(jack, -1, SPOTS.jackFoot.x - 0.3, jack.size.h * 0.74, SPOTS.jackFoot.z + 0.34, show);
    this.atChild(jack, 0.9);
    this.pose(jack);
    this.pailInHand(jack, -1, false, 0.1 * Math.sin(life * 2.4) * (1 - show));

    const hopping = (k - B.hop) / 0.1;
    this.at(jill, SPOTS.jillFoot.x, SPOTS.jillFoot.z, this.toChild(SPOTS.jillFoot));
    jump(jill, jill.pose, hopping, life, 2);
    greet(jill, jill.pose, life + 0.4, during(t, 0.8, 1e9) * (1 - armsUp(hopping)), -1);
    this.atChild(jill, 0.9);
    this.pose(jill);
    this.ropeTo(ROPE.rest);
  },

  /**
   * "Jack and Jill went up the hill": they turn round, feet stepping, and go
   * up the path side by side, the pail swinging with Jack's arm; the child
   * walks up behind them. They slow up the steep top and stop at the well.
   * How fast they are going at each moment is worked out in `rehearse`: the
   * pace never changes at a stroke, and the feet are put down by how far they
   * have walked, so they do not slide.
   */
  up({ into, long, walk: walking, life }) {
    const { jack, jill } = this;
    const going = [[jack, CLIMB.jack, 1, SPOTS.jackFoot, this.climb.jack], [jill, CLIMB.jill, 2, SPOTS.jillFoot, this.climb.jill]];
    let swing = 0;
    for (const [kid, line, seed, from, way] of going) {
      const gone = way.gone(into), pace = way.pace(into);
      const left = line.length - gone;
      const w = along(line, gone);
      const spot = line.pts[line.pts.length - 1];
      const toWell = facingTo(spot, WELL);
      const [turning, walked] = kid.spare;

      // Round from the child to the hill, the feet stepping; the first step of the walk grows out of the last of the turn.
      let yaw = stepTurn(kid, turning, life, seed, this.toChild(from), heading(line, gone), into / TURN);
      kid.hurry.stride = (kid.gait.stride * (1 + HURRY * smooth((pace - 0.7) / 0.8))) / way.fit;
      stroll(kid, walked, way.steps(into) * kid.hurry.stride, kid.hurry, life, seed);
      if (kid === jack) {
        // The arm with the pail on it hangs straighter and swings less.
        walked[AT.armL] *= 0.55;
        walked[AT.armL + 3] = 0.14;
      }
      const moving = smooth(gone / 0.3) * smooth(left / 0.3);
      between(kid.pose, turning, walked, gone / 0.1);
      // Coming to a stop at the well: the last step settles into standing, and the body comes round to face it.
      if (left < 0.1) between(kid.pose, kid.pose, stand(kid, turning, life, seed), (0.1 - left) / 0.1);
      yaw = turnTo(yaw, toWell, (0.6 - left) / 0.6);
      this.at(kid, w.x, w.z, yaw);

      const since = into - way.arrived, before = walking + long - into;
      if (kid === jill && since > 0.25 && way.arrived + 3.3 < walking + long) {
        // There, Jill turns and waves the child on up: "come and see!"; and back to the well before the next line.
        const facing = this.toChild(spot);
        const back = clamp01((before - 0.3) / TURN);
        yaw = back >= 1
          ? stepTurn(kid, kid.pose, life, seed, toWell, facing, (since - 0.25) / TURN)
          : stepTurn(kid, kid.pose, life, seed, facing, toWell, 1 - back);
        kid.mesh.rotation.y = yaw;
        kid.facing = yaw;
        const turned = Math.min(smooth((since - 0.45) / TURN), smooth((before - 0.5) / TURN));
        greet(kid, kid.pose, life, turned, -1);
        this.gazeFrom(kid, a.set(WELL.x, WELL_Y + 1.3, WELL.z), this.child, turned, 0.75);
      } else if (kid === jack && since > 0) {
        // There, Jack has a look down the well, leaning over the wall; and then round at the child, until the next line.
        const peer = during(since, 0.4, 2.5, 0.6);
        const round = Math.min(smooth((since - 2.6) / 0.7), smooth((before - 0.9) / 0.7));
        if (peer > 0) {
          kid.pose[AT.lean] += 0.2 * peer;
          kid.pose[AT.chest] += 0.1 * peer;
          refoot(kid, kid.pose);
        }
        this.gazeFrom(kid, a.set(WELL.x, WELL_Y + lerp(1.3, 0.55, peer), WELL.z), this.child, round, 0.75);
      } else {
        this.gaze(kid, WELL.x, WELL_Y + 1.3, WELL.z, 0.75 * smooth((0.6 - left) / 0.6));
      }
      this.pose(kid);
      if (kid === jack) swing = 0.26 * moving * Math.cos(TAU * (way.steps(into) - 0.12)) + 0.05 * (1 - moving) * Math.sin(life * 2);
    }
    this.pailInHand(jack, -1, false, swing);
    this.ropeTo(ROPE.rest);
  },

  /**
   * "To fetch a pail of water": Jack hangs the pail on the hook, lets it down
   * the well hand over hand, pulls it up brimming, takes it off the hook,
   * turns to the child with it and cheers. One thing melts into the next:
   * his hands go from the pail to the rope and from the rope to the pail, and
   * the pail goes from his hand to the rope and back, without a cut.
   */
  fetch({ t, k, long, life }) {
    const { jack, jill } = this;
    const B = BEATS.fetch;
    const spot = SPOTS.jackWell;
    const toWell = facingTo(spot, WELL);
    const h = jack.size.h;

    // How much rope is out: let down, a moment in the water, pulled up.
    const lowered = smooth((k - B.hook) / (B.down - B.hook)) - smooth((k - B.dip) / (B.top - B.dip));
    const out = lerp(ROPE.rest, ROPE.deep, lowered);
    const full = k > (B.down + B.dip) / 2;

    // What Jack's hands are doing: the pail to the hook, the rope, the pail off the hook, and a cheer.
    const put = clamp01(k / B.hook);
    const span = B.off - B.top;
    const hooking = smooth(put / 0.4) * (1 - smooth((put - 0.6) / 0.4));
    const hauling = smooth((put - 0.6) / 0.4) * (1 - smooth((k - B.top) / (span * 0.4)));
    const taking = smooth((k - B.top - span * 0.05) / (span * 0.4)) * (1 - smooth((k - B.top - span * 0.4) / (span * 0.6)));
    const hung = smooth((put - 0.2) / 0.4) * (1 - smooth((k - B.top - span * 0.4) / (span * 0.6)));
    const turn = TURN / long;
    const cheer = smooth((k - B.cheer) / 0.05);
    const bouncing = smooth((k - B.off - turn) / 0.03);
    const beat = Math.sin(out * 15);

    // Round to the child, feet stepping, once the pail is in his hand.
    const yaw = stepTurn(jack, jack.pose, life, 1, toWell, this.toChild(spot), (k - B.off) / turn);
    this.at(jack, spot.x, spot.z, yaw);
    const p = jack.pose;
    // Leaning in to the hook; back and forward with each pull; and a bounce at the knees for the cheer.
    const lean = 0.3 * hooking + (0.1 - 0.06 * beat) * hauling + 0.2 * taking;
    const bounce = 0.022 * h * (0.5 - 0.5 * Math.cos(life * TAU * 2.1)) * bouncing;
    if (lean > 1e-4 || bounce > 1e-5) {
      p[AT.lean] += lean;
      p[AT.y] -= bounce;
      refoot(jack, p);
    }
    p[AT.chest + 1] += 0.1 * beat * hauling;

    // His left hand to the pail's handle at the hook, to hang it and to take it.
    this.hook(ROPE.rest, b);
    this.reach(jack, -1, b.x - 0.03, b.y + PAIL_HANGS, b.z + 0.04, hooking + taking);
    // Hand over hand on the end of the rope he holds, as long as the rope is moving.
    const hx = spot.x + 0.2 * Math.sin(toWell), hz = spot.z + 0.2 * Math.cos(toWell), hy = WELL_Y + h * 0.78;
    this.reach(jack, 1, hx + 0.05, hy + 0.09 * beat, hz - 0.04, hauling);
    this.reach(jack, -1, hx - 0.05, hy - 0.15 - 0.09 * beat, hz + 0.04, hauling);
    // "Hooray!": the free hand up.
    const arm = jack.size.upperArm + jack.size.foreArm;
    armTo(jack, p, 1, arm * (0.4 + 0.08 * Math.sin(life * 9)), upOf(jack, jack.size.shoulderY + arm * 0.76), arm * 0.14, cheer);
    // His eyes: on the hook, down the well after the pail, and then to the child.
    this.gazeFrom(jack, a.set(WELL.x, lerp(b.y, WELL_Y + 0.9, lowered), WELL.z), this.child, (k - B.off) / turn, 0.8);
    this.pose(jack);

    // The rope: the end he pulls goes to his hand while he pulls, and back to its peg when he lets go.
    this.ropeTo(out, hauling > 0 ? this.hand(jack, 1, grip) : null, hauling);
    // The pail: in his hand, on the rope, or part of the way between the two.
    this.pailInHand(jack, -1, full, 0.04 * Math.sin(life * 2.3));
    c.copy(this.pail.position);
    lie.copy(this.pail.quaternion);
    // It swings on the rope: a little always, more as it is let go and as it comes to the top, and less down the narrow well.
    const sinceTop = Math.max(0, (k - B.top) * long);
    const swing = (0.03 + 0.05 * bell(put * 2 - 1) + 0.07 * smooth(sinceTop / 0.15) * Math.exp(-sinceTop * 1.1)) * (1 - 0.6 * lowered);
    this.pailOnRope(out, full, swing);
    this.pail.position.lerpVectors(c, a.copy(this.pail.position), hung);
    this.pail.position.y += 0.08 * bell(hung) * (k > B.top ? 1 : 0.6);
    this.pail.quaternion.copy(spin.copy(lie).slerp(this.pail.quaternion, hung));

    // A splash comes up out of the well as the pail goes in.
    const splash = (k - B.down) / (B.dip - B.down);
    if (splash > 0 && splash < 1.6) {
      for (let i = 0; i < 9; i += 1) {
        const s = splash * 0.75 - i * 0.03;
        if (s <= 0) continue;
        const round = i * 2.4, wide = 0.12 + 0.05 * (i % 3);
        const y = WELL_Y + WELL.high - 0.05 + (2.6 + 0.3 * (i % 4)) * s - 0.5 * GRAVITY * s * s;
        if (y > WELL_Y + WELL.high - 0.08) this.wet(WELL.x + Math.sin(round) * wide * (1 + s * 2), y, WELL.z + 0.2 + Math.cos(round) * wide * (1 + s), 0.03);
      }
    }
    if (full && out < ROPE.deep - 0.35) this.drips(t, 1 - smooth((k - B.top) / (1 - B.top)) * 0.7);

    // Jill watches the pail all the way: she peers in after it as it goes down, and claps, bobbing, when it is up.
    this.at(jill, SPOTS.jillWell.x, SPOTS.jillWell.z, facingTo(SPOTS.jillWell, WELL));
    stand(jill, jill.pose, life, 2);
    const clapping = smooth((k - B.top) / 0.04);
    jill.pose[AT.lean] += 0.16 * lowered;
    jill.pose[AT.y] -= 0.016 * jill.size.h * Math.cos(life * Math.PI * 2.5) ** 2 * clapping;
    refoot(jill, jill.pose);
    clap(jill, jill.pose, life, clapping, 2.5);
    this.gaze(jill, this.pail.position.x, Math.max(this.pail.position.y, WELL_Y + 0.9), this.pail.position.z, 0.9);
    this.pose(jill);
  },

  /** Jack on his way from the well to the edge with the full pail, `x` of the way through the time for it. Answers how the pail swings. */
  jackSetsOff(x, life) {
    const { jack } = this;
    const gone = this.hurries(jack, SPOTS.jackWell, TUMBLE.jack, x, this.fall, life, 1, this.toChild(SPOTS.jackWell));
    const going = smooth(gone / 0.2);
    jack.pose[AT.armL] *= 1 - 0.45 * going;
    return 0.22 * going * Math.cos(TAU * (STEP_OFF + gone / jack.gait.stride - 0.12)) + 0.04 * (1 - going) * Math.sin(life * 2.3);
  },

  /** "Jack fell down and broke his crown": he walks to the edge with the pail, trips, and rolls head over heels down the path to the child's feet; he sits up, holding his head. */
  fell({ t, k, long, life }) {
    const { jack, jill } = this;
    const B = BEATS.fell;
    const where = this.near.jack;

    // Where the pail is as it leaves his hand: the fall of it starts from there. Worked out once.
    if (k >= B.trip && !this.pailLeft.known) {
      const swing = this.jackSetsOff(1, life);
      strike(jack);
      jack.mesh.updateWorldMatrix(true, true);
      this.pailInHand(jack, -1, true, swing);
      this.pailLeft.at.copy(this.pail.position);
      this.pailLeft.turn.copy(this.pail.quaternion);
      this.pailLeft.known = true;
    }

    if (k < B.trip) {
      const swing = this.jackSetsOff(k / B.trip, life);
      this.pose(jack);
      this.pailInHand(jack, -1, true, swing);
      this.drips(t, 0.3);
    } else if (k < B.land) {
      this.headOverHeels(jack, TUMBLE.jack, (k - B.trip) / (B.land - B.trip), this.fall, life, 1, where.facing);
      this.pose(jack);
    } else {
      // Sitting at the child's feet, dizzy; then both hands to his head, and the stars.
      const sat = (k - B.land) / (1 - B.land);
      this.sitAt(jack, where, life, 1);
      const dizzy = during(k, B.land, B.hold + 0.04, 0.03);
      jack.pose[AT.tilt] += 0.12 * Math.sin(life * 5) * dizzy;
      jack.pose[AT.head + 2] += 0.2 * Math.sin(life * 5 + 1) * dizzy;
      this.atChild(jack, 0.9 * smooth((sat - 0.55) / 0.25));
      this.holdHead(jack, life, during(k, B.hold, 9, 0.04));
      this.pose(jack);
      this.starsOver(jack, life, during(k, B.land + 0.01, 9, 0.03));
    }

    // The pail: flung from his hand as he trips, bouncing down beside him and coming to rest on its side, the water flying out.
    if (k >= B.trip) this.pailFalls((k - B.trip) / (B.land - B.trip), (k - B.trip) * long);

    // Jill watches him go, her eyes on him all the way; as he trips her hands fly to her face and she steps round to see.
    const gasp = during(k, B.trip + 0.02, 9, 0.05);
    const yaw = stepTurn(jill, jill.pose, life, 2, facingTo(SPOTS.jillWell, WELL), facingTo(SPOTS.jillWell, SPOTS.jackNear), (k - B.trip - 0.01) / (TURN / long));
    this.at(jill, SPOTS.jillWell.x, SPOTS.jillWell.z, yaw);
    for (const s of [1, -1]) handTo(jill, jill.pose, s, s * 0.075 * jill.size.h, jill.size.h * 0.8, 0.1 * jill.size.h, gasp);
    this.middle(jack, a);
    this.gaze(jill, a.x, a.y, a.z, 0.95);
    this.pose(jill);
    this.ropeTo(ROPE.rest);
  },

  /** The pail on its way down, `u` of the way (0 as it leaves his hand, 1 at rest), `since` seconds after he tripped. */
  pailFalls(u, since) {
    const left = this.pailLeft.at;
    if (u >= 1) {
      this.pailSpilt(clamp01((u - 1) / 0.25));
    } else {
      const stops = [[left.x, left.z, 0], ...PAIL_BOUNCES.map(([x, z]) => [x, z, PAIL.r]), [PAIL_REST.x, PAIL_REST.z, PAIL.r * 0.9]];
      let leg = PAIL_LEGS.length - 1;
      while (leg > 0 && u < PAIL_LEGS[leg][0]) leg -= 1;
      const [began, high] = PAIL_LEGS[leg];
      const ends = leg + 1 < PAIL_LEGS.length ? PAIL_LEGS[leg + 1][0] : 1;
      const part = clamp01((u - began) / (ends - began));
      const [x0, z0, up0] = stops[leg], [x1, z1, up1] = stops[leg + 1];
      // The last leg is a roll along the grass, slowing; the others are bounces.
      const along1 = leg === PAIL_LEGS.length - 1 ? 1 - (1 - part) ** 2 : part;
      const x = lerp(x0, x1, along1), z = lerp(z0, z1, along1);
      // The first leg begins where his hand let it go.
      const y0 = leg === 0 ? left.y : heightAt(x0, z0) + up0;
      const y = lerp(y0, heightAt(x1, z1) + up1, along1) + high * 4 * part * (1 - part);
      this.pail.visible = true;
      this.pail.position.set(x, Math.max(y, heightAt(x, z) + PAIL.r * 0.85), z);
      // End over end, less and less, into the way it will lie; the turning grows out of how it hung in his hand.
      axis.set(1, 0, 0.25).normalize();
      spin.setFromAxisAngle(axis, (1 - u) ** 1.6 * TAU * 2.6);
      this.pail.quaternion.copy(this.pailLeft.turn).slerp(spin.multiply(PAIL_LIES), smooth(u / 0.07));
      this.handle.rotation.set(-1.25 * u, 0, 0);
      this.fill(1 - u / 0.14);
      this.puddle.visible = false;
    }

    // The water: every drop from where the pail was when it left, on its own way through the air.
    for (const d of this.spray) {
      const s = (u - d.at) * (since / Math.max(u, 1e-3));
      if (u < d.at || s > 1.4) continue;
      let leg = PAIL_LEGS.length - 1;
      while (leg > 0 && d.at < PAIL_LEGS[leg][0] - 0.001) leg -= 1;
      const [x0, z0] = leg === 0 ? [left.x, left.z] : PAIL_BOUNCES[leg - 1];
      const y0 = leg === 0 ? left.y + 0.1 : heightAt(x0, z0) + PAIL.r + 0.05;
      const x = x0 + d.vx * s, z = z0 + d.vz * s, y = y0 + d.vy * s - 0.5 * GRAVITY * s * s;
      if (y > heightAt(x, z) + 0.01) this.wet(x, y, z, d.size);
    }
  },

  /** "And Jill came tumbling after": she runs to the edge after him, trips, and rolls over and over down the path; they sit side by side. */
  tumble({ k, life }) {
    const { jack, jill } = this;
    const B = BEATS.tumble;
    const where = this.near.jill;
    const h = jill.size.h;

    if (k < B.trip) {
      // She runs to the edge after him, her hands coming down from her face.
      const x = k / B.trip;
      this.hurries(jill, SPOTS.jillWell, TUMBLE.jill, x, this.after, life, 2, facingTo(SPOTS.jillWell, SPOTS.jackNear));
      for (const s of [1, -1]) handTo(jill, jill.pose, s, s * 0.075 * h, h * 0.8, 0.1 * h, 1 - x / 0.7);
    } else if (k < B.land) {
      this.overAndOver(jill, TUMBLE.jill, (k - B.trip) / (B.land - B.trip), this.after, life, 2, where.facing);
    } else {
      const sat = (k - B.land) / (1 - B.land);
      this.sitAt(jill, where, life, 2);
      const dizzy = during(k, B.land, B.land + 0.1, 0.03);
      jill.pose[AT.tilt] += 0.1 * Math.sin(life * 5) * dizzy;
      // She looks at Jack, worried; then both look at the child.
      this.gazeFrom(jill, a.set(this.near.jack.spot.x, heightAt(this.near.jack.spot.x, this.near.jack.spot.z) + 0.75, this.near.jack.spot.z), this.child, (sat - 0.55) / 0.2, 0.9 * smooth(sat / 0.15));
    }
    this.pose(jill);

    // Jack, sitting, still holding his head; he watches her all the way down, lets go when she lands, and then looks at the child.
    this.sitAt(jack, this.near.jack, life, 1);
    const sore = 1 - smooth((k - B.stars) / 0.12);
    const landed = (k - B.land) / (1 - B.land);
    this.middle(jill, b);
    this.gazeFrom(jack, this.child, b, k / 0.08, 0.9);
    if (landed > 0.55) this.gazeFrom(jack, b, this.child, (landed - 0.55) / 0.2, 0.9);
    this.holdHead(jack, life, sore);
    this.pose(jack);
    this.starsOver(jack, life, sore);

    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  /** "Up they get": they get up off the grass, dust themselves off, jump for joy and laugh. Nobody is hurt. */
  fine({ k, life }) {
    const B = BEATS.fine;
    const kids = [[this.jack, this.near.jack, 1, 0], [this.jill, this.near.jill, 2, 0.02]];
    for (const [kid, where, seed, late] of kids) {
      const s = k - late;
      const h = kid.size.h;
      const p = kid.pose;
      this.at(kid, where.x, where.z, where.facing);
      const rising = (s - B.up[0]) / (B.up[1] - B.up[0]);
      if (rising < 1) {
        getUp(kid, p, rising, life, seed, where.back);
        this.atChild(kid, 0.9 * smooth((rising - 0.6) / 0.4));
      } else if (s < B.jump[1] && s >= B.jump[0]) {
        // Two jumps for joy.
        jump(kid, p, (((s - B.jump[0]) / (B.jump[1] - B.jump[0])) * 2) % 1, life, seed);
        this.atChild(kid, 0.9);
      } else {
        stand(kid, p, life, seed);
        const dust = during(s, B.dust[0], B.dust[1], 0.025);
        const waving = during(s, B.wave, 9, 0.04);
        const laugh = during(s, B.laugh, 9, 0.03) * (1 - 0.6 * waving);
        // Dusting off: bent a little, the hands brushing down the clothes by turns. Laughing: leaning back, shoulders shaking.
        const shake = Math.sin(life * 15 + seed);
        p[AT.lean] += 0.22 * dust - 0.1 * laugh;
        p[AT.y] += 0.012 * h * shake * laugh - 0.02 * h * dust;
        refoot(kid, p);
        this.atChild(kid, 0.9);
        p[AT.head] += 0.3 * dust + (-0.22 + 0.05 * shake) * laugh;
        p[AT.chest] += (-0.08 + 0.035 * shake) * laugh;
        p[AT.chest + 1] += 0.12 * Math.sin(life * 5.5) * dust;
        p[AT.chest + 2] += 0.04 * shake * laugh;
        for (const side of [1, -1]) {
          // Down the front of the clothes and up again, as far as the arm goes easily.
          const brush = Math.sin(life * 11 + (side > 0 ? 0 : Math.PI));
          const arm = kid.size.upperArm + kid.size.foreArm;
          armTo(kid, p, side, side * 0.1 * h, upOf(kid, kid.size.shoulderY - arm * (0.62 + 0.2 * brush)), 0.1 * h, dust);
        }
        // A hand on the tummy; then a wave.
        const tummy = seed === 1 ? -1 : 1;
        armTo(kid, p, tummy, tummy * 0.03 * h, upOf(kid, kid.size.shoulderY - (kid.size.upperArm + kid.size.foreArm) * 0.55), 0.12 * h, laugh);
        greet(kid, p, life + seed, waving, -tummy);
      }
      this.pose(kid);
    }
    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  /** The whole rhyme together: they clap along, bobbing and swaying to it, look at each other now and then, and wave at the end. */
  together({ t, k, life }) {
    const waving = during(k, BEATS.together.wave, 9, 0.03);
    const clapping = during(t, 1.2, 1e9) * (1 - waving);
    for (const [kid, where, other, seed, s] of [[this.jack, this.near.jack, this.near.jill, 1, 1], [this.jill, this.near.jill, this.near.jack, 2, -1]]) {
      const h = kid.size.h;
      const p = kid.pose;
      this.at(kid, where.x, where.z, where.facing);
      stand(kid, p, life, seed);
      // Down a little at the knees on every clap, and from one foot to the other every two.
      const beat = life * Math.PI * 1.25;
      const sway = Math.sin(beat + seed * 0.4);
      p[AT.y] -= 0.018 * h * Math.cos(beat) ** 2 * clapping;
      p[AT.x] += 0.012 * h * sway * clapping;
      p[AT.tilt] += 0.04 * sway;
      p[AT.chest + 2] -= 0.07 * sway;
      refoot(kid, p);
      clap(kid, p, life, clapping, 1.25);
      greet(kid, p, life + seed, waving, s);
      // Mostly at the child; now and then at each other.
      const glance = (Math.sin(life * 0.55 + seed * 2.6) - 0.72) / 0.2;
      this.gazeFrom(kid, this.child, a.set(other.x, heightAt(other.x, other.z) + h * 0.9, other.z), glance, 0.9);
      this.pose(kid);
    }
    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  bye({ t, k, life }) {
    const hopping = (k - BEATS.bye.hop) / 0.09;
    for (const [kid, where, seed, s] of [[this.jack, this.near.jack, 1, 1], [this.jill, this.near.jill, 2, -1]]) {
      this.at(kid, where.x, where.z, where.facing);
      jump(kid, kid.pose, hopping - (seed - 1) * 0.12, life, seed);
      greet(kid, kid.pose, life + seed * 0.3, during(t, 0.3, 1e9) * (1 - armsUp(hopping - (seed - 1) * 0.12)), s);
      this.atChild(kid, 0.9);
      this.pose(kid);
    }
    this.pailSpilt();
    this.ropeTo(ROPE.rest);
  },

  /* ------------------------------------------------------------ frames -- */

  /**
   * One picture: the class is on step `index` (0 for the first), `into`
   * seconds into it.
   *
   * Where everybody is depends only on that, as before. Two small things are
   * carried from one picture to the next, so that nothing jumps when a step
   * changes: the clock that breathing and swaying are counted on, which goes
   * on from step to step; and what each child was doing as the last step
   * ended, which melts into the new step over its first half second.
   */
  frame(index, into) {
    const { jack, jill, last } = this;
    const act = this.acts[index] ?? 'hello';
    // The spoken part of the step: after any walk to it.
    const walking = this.walks[index] || 0;
    const long = Math.max(2, (this.times[index] || 9) - walking);
    const t = into - walking;

    if (last.index === index && into >= last.into) {
      this.life += Math.min(0.1, into - last.into);
    } else {
      // A new step (or this one begun again): keep what was on show, to melt out of.
      const shown = last.index >= 0;
      for (const kid of [jack, jill]) {
        kid.was.on = shown;
        kid.was.pose.set(kid.pose);
        kid.was.at.copy(kid.mesh.position);
        kid.was.turn.copy(kid.mesh.quaternion);
      }
      this.pailWas.on = shown && this.pail.visible;
      this.pailWas.at.copy(this.pail.position);
      this.pailWas.turn.copy(this.pail.quaternion);
      this.meltFrom = into;
      this.fresh = true;
    }
    last.index = index;
    last.into = into;
    this.melted = smooth((into - this.meltFrom) / MELT);

    this.pail.visible = false;
    this.puddle.visible = false;
    this.stars.visible = false;
    this.drops.count = 0;
    if (this.fresh) {
      // Somebody who is somewhere else altogether in the new step (the lesson was taken back to its start) is put there: a child is not slid across the hill.
      this.melted = 1;
      this[act]({ into, t, k: clamp01(t / long), long, walk: walking, life: this.life });
      for (const kid of [jack, jill]) if (kid.was.at.distanceTo(kid.mesh.position) > 0.7) kid.was.on = false;
      if (!this.pail.visible || this.pailWas.at.distanceTo(this.pail.position) > 0.7) this.pailWas.on = false;
      this.fresh = false;
      this.melted = smooth((into - this.meltFrom) / MELT);
      this.pail.visible = false;
      this.puddle.visible = false;
      this.stars.visible = false;
      this.drops.count = 0;
    }
    this[act]({ into, t, k: clamp01(t / long), long, walk: walking, life: this.life });
    if (this.melted < 1 && this.pailWas.on && this.pail.visible) {
      this.pail.position.lerpVectors(this.pailWas.at, c.copy(this.pail.position), this.melted);
      this.pail.quaternion.copy(spin.copy(this.pailWas.turn).slerp(this.pail.quaternion, this.melted));
    }
    this.drops.instanceMatrix.needsUpdate = true;
  },

  tick() {
    if (!this.jack || !this.jill) return;
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    // Where the child watching is, in the land.
    this.el.sceneEl.camera.getWorldPosition(eyes);
    this.child.copy(eyes).applyMatrix4(this.undo);
    this.frame(Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1)), stepSeconds());
  },
});

/** The pail's way down: when each leg of it begins (as a part of the fall) and how high it bounces on that leg. The last leg is a roll. */
const PAIL_LEGS = [[0, 0.5], [0.3, 0.42], [0.56, 0.24], [0.76, 0]];
/** How the pail lies when it has come to rest: on its side, its mouth to the child and a little up. */
const PAIL_LIES = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.3, 0.16, 1).normalize());
