/**
 * The hill of the rhyme "Jack and Jill" (tools/build/rhymejackjill.js), and
 * Jack and Jill on it.
 *
 *   jackhill     the hill: a round hump of dry earth with a flat top, made of
 *                exactly the same ground as the flat land round it (same
 *                pictures, laid out on the land the same way), so there is no
 *                join to see. Stone steps climb its front-right face, and on
 *                top is a village well: a ring of stones, a stone apron, and
 *                two wooden posts with a beam across them. One mesh for the
 *                earth, one for the stones and wood.
 *   jackjilllife Jack, Jill, the pail, the rope and the pulley wheel, line by line:
 *                hello    at the foot of the steps; they wave. Jack has the pail;
 *                up       they climb the steps to the well, Jack first;
 *                fetch    Jack lets the pail down the well on the rope and
 *                         pulls it up full; Jill claps;
 *                fell     Jack walks to the edge with the full pail, trips, and
 *                         tumbles head over heels down the hill to the bottom,
 *                         where he ends up sitting, rubbing his head. The pail
 *                         lands on its side at the top and the water runs out.
 *                         Jill puts her hands to her face;
 *                tumble   Jill comes tumbling after, and ends up sitting by him;
 *                fine     they get up, jump for joy and wave: nobody is hurt;
 *                together, bye  standing at the foot of the hill; they wave.
 *
 * A tumble is a roll, not a fall: the child curls up as if sitting and goes
 * over and over down the slope, three times, and comes out of it sitting up.
 * Nothing is hurt or broken, and the next line shows them both up and laughing.
 *
 * As in rainhouse.js nothing here remembers anything: each frame asks "second
 * 3 of the step called `fell`: where is Jack?", so a paused lesson holds still
 * and thirty headsets agree.
 */

import { finishGround, groundLook, groundMap, groundUniforms } from '../scene/ground-material.js';
import { HILL, SPILL, SPOTS, STEPS, TUMBLE, WELL, heightAt } from './jackjill-plan.js';
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { clap, gaitOf, hop, lookAt, sit, stand, walk, wave } from './people-moves.js';
import { AT, between, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));
const lerp = (a, b, k) => a + (b - a) * k;

/** Where the ground plane's pictures are pinned: it is 140 m across, centred on the land (index.html). */
const PLANE = 140;

/** The well's numbers, in the land. */
const WELL_Y = heightAt(WELL.x, WELL.z);
const PULLEY = { x: WELL.x, y: WELL_Y + WELL.beam - 0.16, z: WELL.z, r: 0.09 };

AFRAME.registerComponent('jackhill', {
  schema: {
    /** The ground texture set: the same one the stage's flat ground uses, so the hill is the same earth. */
    texture: { type: 'string', default: 'earth' },
    /** The stage ground's `repeat`: the hill's pictures are laid out to match it. */
    repeat: { type: 'number', default: 40 },
    /** Squares along each side of the patch of land the hill is pressed into. */
    segments: { type: 'number', default: 72 },
    stone: { type: 'color', default: '#a08f7a' },
    wood: { type: 'color', default: '#6b4a2e' },
  },

  init() {
    const { texture, repeat, segments, stone, wood } = this.data;
    const root = new THREE.Group();

    // --- The earth: a square of land round the hill, its every corner raised to the hill's height.
    const half = HILL.foot / 0.92 + 1.2;
    const geometry = new THREE.PlaneGeometry(half * 2, half * 2, segments, segments);
    geometry.rotateX(-Math.PI / 2);
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i) + HILL.x, z = pos.getZ(i) + HILL.z;
      pos.setXYZ(i, x, heightAt(x, z) + 0.012, z);
      // Where the flat plane would put its pictures at this place: then the two are one ground.
      uv.setXY(i, (x + PLANE / 2) / PLANE, (PLANE / 2 - z) / PLANE);
    }
    pos.needsUpdate = true;
    uv.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.setAttribute('uv2', uv);

    const look = groundLook(`${texture}_color.jpg`);
    const map = (name, colorSpace) => groundMap(`${texture}_${name}.jpg`, repeat, colorSpace);
    const material = new THREE.MeshStandardMaterial({
      map: map('color', THREE.SRGBColorSpace),
      normalMap: map('normal'),
      normalScale: new THREE.Vector2(look.bump, look.bump),
      aoMap: map('ao'),
      roughness: 1,
      metalness: 0,
    });
    const uniforms = groundUniforms();
    uniforms.uSoften.value = look.soften;
    uniforms.uPatches.value = look.patches;
    uniforms.uDry.value.set(look.dry);
    finishGround(material, uniforms);
    const earth = new THREE.Mesh(geometry, material);
    earth.receiveShadow = true;
    earth.castShadow = false;
    root.add(earth);
    this.textures = [material.map, material.normalMap, material.aoMap];
    this.material = material;

    // --- Stones and wood.
    const parts = [];
    let seed = 11;
    const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const tone = (base, spread = 0.12) => {
      const c = new THREE.Color(base);
      const k = 1 + (random() - 0.5) * spread * 2;
      return `#${c.multiplyScalar(k).getHexString()}`;
    };

    // The steps: flat stones set into the slope, each a little higher than the last.
    const dx = STEPS.to.x - STEPS.from.x, dz = STEPS.to.z - STEPS.from.z;
    const long = Math.hypot(dx, dz);
    const turn = Math.atan2(dx, dz);
    const count = Math.round(long / STEPS.every);
    for (let i = 0; i < count; i += 1) {
      const k = (i + 0.5) / count;
      const x = STEPS.from.x + dx * k, z = STEPS.from.z + dz * k;
      const y = heightAt(x, z) + 0.04;
      const wide = STEPS.wide * (0.94 + random() * 0.1);
      parts.push({
        geometry: new THREE.BoxGeometry(wide, 0.36, STEPS.every * 1.08),
        matrix: place(x + (random() - 0.5) * 0.05, y - 0.18, z, { ry: turn + (random() - 0.5) * 0.06, rz: (random() - 0.5) * 0.03 }),
        color: tone(stone), shade: [0.72, 1.06],
      });
      // A rough stone at each end, holding the step in.
      for (const s of [-1, 1]) {
        const ex = x + Math.cos(turn) * s * (wide / 2 + 0.1), ez = z - Math.sin(turn) * s * (wide / 2 + 0.1);
        if (i % 2) continue;
        parts.push({
          geometry: new THREE.DodecahedronGeometry(0.13 + random() * 0.05, 0),
          matrix: place(ex, heightAt(ex, ez) + 0.03, ez, { ry: random() * 3, sy: 0.7 }),
          color: tone('#8f8170'), shade: [0.7, 1.05], flat: true,
        });
      }
    }

    // The well: an apron of flat stone, a ring of stones three courses high and a cap.
    parts.push({ geometry: new THREE.CylinderGeometry(1.08, 1.12, 0.1, 22), matrix: place(WELL.x, WELL_Y + 0.03, WELL.z), color: '#a69887', shade: [0.85, 1] });
    const ring = 13;
    for (let course = 0; course < 3; course += 1) {
      for (let i = 0; i < ring; i += 1) {
        const a = ((i + (course % 2) * 0.5) / ring) * Math.PI * 2;
        const r = WELL.radius - 0.08;
        parts.push({
          geometry: new THREE.BoxGeometry(0.3, 0.2, 0.17),
          matrix: place(WELL.x + Math.sin(a) * r, WELL_Y + 0.17 + course * 0.2, WELL.z + Math.cos(a) * r, { ry: a + (random() - 0.5) * 0.08 }),
          color: tone(stone, 0.16), shade: [0.8, 1.05],
        });
      }
    }
    parts.push({
      geometry: new THREE.CylinderGeometry(WELL.radius + 0.02, WELL.radius + 0.02, 0.09, 26, 1, true),
      matrix: place(WELL.x, WELL_Y + WELL.high - 0.045, WELL.z), color: '#b5a691',
    });
    parts.push({ geometry: new THREE.RingGeometry(WELL.radius - 0.17, WELL.radius + 0.02, 26), matrix: place(WELL.x, WELL_Y + WELL.high, WELL.z, { rx: -Math.PI / 2 }), color: '#b5a691' });
    // Inside: dark stone going down, and the water far below.
    parts.push({ geometry: new THREE.CylinderGeometry(WELL.radius - 0.16, WELL.radius - 0.16, 1.6, 20, 1, true), matrix: place(WELL.x, WELL_Y + WELL.high - 0.8, WELL.z), color: '#3b342d', shade: [0.25, 0.9] });
    parts.push({ geometry: new THREE.CircleGeometry(WELL.radius - 0.16, 20), matrix: place(WELL.x, WELL_Y - 0.55, WELL.z, { rx: -Math.PI / 2 }), color: '#1e2c33' });

    // The posts, front and back, and the beam the pulley hangs from.
    const top = WELL_Y + WELL.beam;
    for (const s of [-1, 1]) {
      parts.push(rod([WELL.x, WELL_Y, WELL.z + s * WELL.posts], [WELL.x, top + 0.06, WELL.z + s * WELL.posts], 0.055, wood, 7));
      parts.push({ geometry: new THREE.BoxGeometry(0.22, 0.12, 0.22), matrix: place(WELL.x, WELL_Y + 0.06, WELL.z + s * WELL.posts), color: '#8f8170' });
    }
    parts.push(rod([WELL.x, top, WELL.z - WELL.posts - 0.08], [WELL.x, top, WELL.z + WELL.posts + 0.08], 0.05, '#5d4027', 7));
    // The pulley's frame: two cheeks hanging from the beam either side of the wheel.
    for (const s of [-1, 1]) parts.push({ geometry: new THREE.BoxGeometry(0.05, 0.22, 0.02), matrix: place(PULLEY.x, PULLEY.y + 0.08, PULLEY.z + s * 0.035), color: '#4a3a2a' });

    const built = new THREE.Mesh(mergeParts(parts), flatMaterial());
    built.castShadow = true;
    built.receiveShadow = true;
    root.add(built);

    this.el.setObject3D('mesh', root);
  },

  remove() {
    for (const t of this.textures) t?.dispose();
    this.material?.dispose();
    this.el.removeObject3D('mesh');
  },
});

/* ---------------------------------------------------------- the children */

const TALL = { jack: 1.12, jill: 1.08 };
/** How fast they climb, in metres a second along the ground. */
const CLIMB = 0.95;
/** Turns head over heels in one tumble. */
const TURNS = 3;

const a = new THREE.Vector3();
const b = new THREE.Vector3();
const axis = new THREE.Vector3();
const spin = new THREE.Quaternion();
const face = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const ropeFrom = new THREE.Vector3();
const ropeEnd = new THREE.Vector3();
const ropeDir = new THREE.Vector3();
const grip = new THREE.Vector3();

/** Along a way of points, `gone` metres: where, and which way it faces. Past the end: the end. */
function along(way, gone) {
  let left = Math.max(0, gone);
  for (let i = 0; i < way.length - 1; i += 1) {
    const p = way[i], q = way[i + 1];
    const long = Math.hypot(q.x - p.x, q.z - p.z);
    if (left <= long) {
      const k = left / long;
      return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, facing: Math.atan2(q.x - p.x, q.z - p.z), done: false };
    }
    left -= long;
  }
  const p = way[way.length - 2], q = way[way.length - 1];
  return { x: q.x, z: q.z, facing: Math.atan2(q.x - p.x, q.z - p.z), done: true };
}
const lengthOf = (way) => way.slice(1).reduce((sum, q, i) => sum + Math.hypot(q.x - way[i].x, q.z - way[i].z), 0);
const facingTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * smooth(k);

AFRAME.registerComponent('jackjilllife', {
  schema: {
    acts: { type: 'string', default: 'hello up fetch fell tumble fine together bye' },
  },

  init() {
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.root = new THREE.Group();
    this.undo = new THREE.Matrix4();
    this.el.setObject3D('life', this.root);

    // The ways they climb: from where each stands at the foot, up the steps, to their places at the well.
    this.ways = {
      jack: [SPOTS.jackFoot, STEPS.from, STEPS.to, SPOTS.jackWell],
      jill: [SPOTS.jillFoot, STEPS.from, STEPS.to, SPOTS.jillFront, SPOTS.jillWell],
    };

    this.makePail();
    this.makeRope();

    fetchModels(this.el.sceneEl, ['boy', 'girl']).then((models) => {
      if (this.left) return;
      this.jack = person(models, { kind: 'boy', height: TALL.jack, tone: 1, own: { top: '#d9483b', bottom: '#2f4f7a' }, wear: { shirt: '#d9483b', shorts: '#2f4f7a' } }, true);
      this.jill = person(models, { kind: 'girl', height: TALL.jill, tone: 2, own: { top: '#f2c84b', bottom: '#7a3fa0' }, wear: { frock: '#f2c84b' } }, true);
      for (const kid of [this.jack, this.jill]) {
        kid.gait = gaitOf(kid, { bounce: 0.55 });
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

  /** A tin pail with a wire handle; its middle is its origin. The water in it shows when it is full. */
  makePail() {
    const pail = new THREE.Group();
    const tin = new THREE.MeshStandardMaterial({ color: '#9aa3a8', metalness: 0.55, roughness: 0.45, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.2, 18, 1, true), tin);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(0.085, 18), tin);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.1;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.007, 5, 24), tin);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.1;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.005, 4, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#5c6266', metalness: 0.6, roughness: 0.5 }));
    handle.position.y = 0.1;
    this.water = new THREE.Mesh(new THREE.CircleGeometry(0.1, 18), new THREE.MeshStandardMaterial({ color: '#4d7f98', roughness: 0.15, metalness: 0.1 }));
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = 0.075;
    for (const m of [body, floor, rim, handle]) { m.castShadow = true; pail.add(m); }
    pail.add(this.water);
    pail.visible = false;
    this.pail = pail;
    this.root.add(pail);

    // The water that ran out of it, darkening the earth at the top of the hill.
    const wet = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshStandardMaterial({ color: '#4a3526', roughness: 0.35, transparent: true, opacity: 0.75, depthWrite: false }));
    wet.rotation.x = -Math.PI / 2;
    wet.position.set(SPILL.x + 0.15, heightAt(SPILL.x, SPILL.z) + 0.02, SPILL.z + 0.3);
    wet.scale.set(1, 1.5, 1);
    wet.visible = false;
    this.wet = wet;
    this.root.add(wet);
  },

  /** The rope down the well, the end Jack pulls, and the pulley wheel. */
  makeRope() {
    const hemp = new THREE.MeshStandardMaterial({ color: '#b39a6a', roughness: 0.9 });
    const strand = () => {
      const g = new THREE.CylinderGeometry(0.009, 0.009, 1, 5);
      g.translate(0, -0.5, 0); // top at the origin, one metre down
      const m = new THREE.Mesh(g, hemp);
      m.castShadow = true;
      this.root.add(m);
      return m;
    };
    this.rope = strand();
    this.pull = strand();
    const wheel = new THREE.Group();
    const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(PULLEY.r, PULLEY.r, 0.045, 16), new THREE.MeshStandardMaterial({ color: '#5a3d24', roughness: 0.8 }));
    rimMesh.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(PULLEY.r * 1.9, 0.02, 0.05), new THREE.MeshStandardMaterial({ color: '#3d2a19' }));
    wheel.add(rimMesh, spoke);
    wheel.position.set(PULLEY.x, PULLEY.y, PULLEY.z);
    wheel.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.wheel = wheel;
    this.root.add(wheel);
  },

  /** The rope hanging `long` metres from the wheel, and the other end from the wheel to (x, y, z), or slack. */
  ropeTo(long, hand) {
    // Down into the well from the wheel's left side; the end Jack pulls comes off its right, towards him.
    this.rope.position.set(PULLEY.x - PULLEY.r, PULLEY.y, PULLEY.z);
    this.rope.quaternion.identity();
    this.rope.scale.set(1, long, 1);
    this.wheel.rotation.set(0, 0, -long / PULLEY.r);
    const from = ropeFrom.set(PULLEY.x + PULLEY.r, PULLEY.y, PULLEY.z);
    const to = hand ?? ropeEnd.set(WELL.x + WELL.radius - 0.08, WELL_Y + WELL.high + 0.04, WELL.z + 0.12);
    const d = ropeDir.copy(to).sub(from);
    this.pull.position.copy(from);
    this.pull.scale.set(1, Math.max(0.01, d.length()), 1);
    this.pull.quaternion.setFromUnitVectors(UP, d.normalize().negate());
  },

  /** Where the pail's middle is when it hangs from the rope `long` metres down. */
  hook(long, out) { return out.set(PULLEY.x - PULLEY.r, PULLEY.y - long - 0.205, PULLEY.z); },

  /* ------------------------------------------------------------ helpers -- */

  /** Stand a child at a place on the hill, facing a way, upright. */
  at(kid, x, z, facing) {
    kid.mesh.visible = true;
    kid.mesh.position.set(x, heightAt(x, z) + 0.03, z);
    kid.mesh.rotation.set(0, facing, 0);
  },

  /** Turn a child's head to a place in the land. */
  gaze(kid, x, y, z, much = 1) {
    const p = kid.pose, at = kid.mesh.position, f = kid.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(f) - dz * Math.sin(f), dx * Math.sin(f) + dz * Math.cos(f), y - (at.y + kid.size.h * 0.9 + p[AT.y]), much);
  },

  atChild(kid, much = 1) { this.gaze(kid, 0, 1.2, 0.2, much); },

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

  /** The pail in a child's hand, by its handle (after `pose`). */
  pailInHand(kid, s, full) {
    this.hand(kid, s, a);
    this.pail.visible = true;
    this.pail.quaternion.identity();
    this.pail.position.set(a.x, a.y - 0.2, a.z);
    this.water.visible = full;
  },

  /** On its side at the top of the hill, empty. */
  pailSpilt() {
    this.pail.visible = true;
    this.pail.rotation.set(Math.PI / 2, 0, 0.5);
    this.pail.position.set(SPILL.x, heightAt(SPILL.x, SPILL.z) + 0.105, SPILL.z);
    this.water.visible = false;
  },

  /** Walk a child `gone` metres along a way. */
  walkWay(kid, way, gone, t, seed, endFacing) {
    const w = along(way, gone);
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
   * The tumble. Up to `trip` seconds the child stumbles forward at the top;
   * then, curled up as if sitting, goes head over heels down the slope to the
   * bottom, and comes out of it sitting up. `k` is how far through (0 to 1).
   */
  roll(kid, way, k, t, seed) {
    const { from, to } = way;
    const facing = facingTo(from, to);
    const fx = Math.sin(facing), fz = Math.cos(facing);
    const h = kid.size.h;
    const centre = h * 0.25;

    // Stumbling (k < 0.12), then rolling.
    const trip = smooth(k / 0.12);
    const roll = smooth((k - 0.12) / 0.88);
    const angle = 0.55 * trip + (TURNS * Math.PI * 2 - 0.55) * roll;

    // The pose: standing and pitching forward, arms out, becoming a sitting ball.
    const [standing, sitting] = kid.spare;
    stand(kid, standing, t, seed);
    standing[AT.lean] += 0.35 * trip;
    for (const s of [1, -1]) standing[s > 0 ? AT.armR : AT.armL] += 1.1 * trip;
    sit(kid, sitting, t, seed);
    between(kid.pose, standing, sitting, smooth((k - 0.1) / 0.12));

    // Where the ball is: on the slope, its middle `centre` above the ground.
    const x = lerp(from.x, to.x, roll), z = lerp(from.z, to.z, roll);
    const y = heightAt(x, z) + 0.03 + centre;
    axis.set(fz, 0, -fx);
    spin.setFromAxisAngle(axis, angle);
    face.setFromAxisAngle(UP, facing);
    kid.mesh.visible = true;
    kid.mesh.quaternion.copy(spin).multiply(face);
    // The feet are the figure's origin; the middle of the ball is `centre` above them.
    a.set(0, centre, 0).applyQuaternion(kid.mesh.quaternion);
    kid.mesh.position.set(x - a.x, y - a.y, z - a.z);
  },

  /** Sitting at the bottom of the hill, where a tumble ended. */
  sitAt(kid, way, t, seed) {
    this.at(kid, way.to.x, way.to.z, facingTo(way.from, way.to));
    sit(kid, kid.pose, t, seed);
  },

  /** Getting up from sitting at the foot of the hill, turning to the child: `k` of the way. */
  getUp(kid, way, k, t, seed) {
    const facing = turnTo(facingTo(way.from, way.to), facingTo(way.to, { x: 0, z: 0.2 }), k);
    this.at(kid, way.to.x, way.to.z, facing);
    const [sitting, standing] = kid.spare;
    sit(kid, sitting, t, seed);
    stand(kid, standing, t, seed);
    between(kid.pose, sitting, standing, k);
  },

  /** Standing at the foot of the hill, facing the child. */
  atFoot(kid, way, t, seed) {
    this.at(kid, way.to.x, way.to.z, facingTo(way.to, { x: 0, z: 0.2 }));
    stand(kid, kid.pose, t, seed);
  },

  /* ------------------------------------------------------- the lines -- */

  hello(t) {
    const { jack, jill } = this;
    this.at(jack, SPOTS.jackFoot.x, SPOTS.jackFoot.z, facingTo(SPOTS.jackFoot, { x: 0, z: 0 }));
    stand(jack, jack.pose, t, 1);
    wave(jack, jack.pose, t, during(t, 0.6, 99), 1);
    this.atChild(jack);
    this.pose(jack);
    this.pailInHand(jack, -1, false);

    this.at(jill, SPOTS.jillFoot.x, SPOTS.jillFoot.z, facingTo(SPOTS.jillFoot, { x: 0, z: 0 }));
    stand(jill, jill.pose, t, 2);
    wave(jill, jill.pose, t + 0.4, during(t, 1.0, 99), -1);
    this.atChild(jill);
    this.pose(jill);
    this.ropeTo(0.55);
  },

  /** "Jack and Jill went up the hill": up the steps to the well, Jack first. */
  up(t) {
    const { jack, jill } = this;
    this.walkWay(jack, this.ways.jack, Math.max(0, t - 0.3) * CLIMB, t, 1, facingTo(SPOTS.jackWell, WELL));
    this.gaze(jack, WELL.x, WELL_Y + 1, WELL.z, 0.5);
    this.pose(jack);
    this.pailInHand(jack, -1, false);

    this.walkWay(jill, this.ways.jill, Math.max(0, t - 1.0) * CLIMB, t, 2, facingTo(SPOTS.jillWell, WELL));
    this.pose(jill);
    this.ropeTo(0.55);
  },

  /** "To fetch a pail of water": down the well on the rope, and up full. */
  fetch(t) {
    const { jack, jill } = this;
    const facing = facingTo(SPOTS.jackWell, WELL);
    this.at(jack, SPOTS.jackWell.x, SPOTS.jackWell.z, facing);
    stand(jack, jack.pose, t, 1);
    jack.pose[AT.lean] += 0.08;

    // How far down the rope is: hooked on, let down, a moment under, pulled up.
    const deep = 1.78;
    const long = t < 0.9 ? 0.55
      : t < 2.6 ? lerp(0.55, deep, smooth((t - 0.9) / 1.7))
      : t < 3.0 ? deep
      : t < 5.0 ? lerp(deep, 0.55, smooth((t - 3.0) / 2.0))
      : 0.55;
    const full = t > 2.8;

    // His hands on the end he pulls: hand over hand while it moves.
    const hands = a.set(SPOTS.jackWell.x - 0.28, WELL_Y + 0.95, SPOTS.jackWell.z - 0.06);
    if (t < 0.9) {
      // Hooking the pail on: his right hand takes it to the rope's end.
      this.hook(0.55, b);
      this.reach(jack, 1, b.x + 0.06, b.y + 0.2, b.z, smooth(t / 0.4));
      this.pose(jack);
      const k = smooth((t - 0.2) / 0.6);
      this.hand(jack, -1, a);
      this.pail.visible = true;
      this.pail.quaternion.identity();
      this.pail.position.set(lerp(a.x, b.x, k), lerp(a.y - 0.2, b.y, k), lerp(a.z, b.z, k));
      this.water.visible = false;
      this.ropeTo(long);
    } else if (t < 5.0) {
      const beat = Math.sin(t * 5);
      this.reach(jack, 1, hands.x - 0.03, hands.y + 0.1 * beat, hands.z - 0.05, 1);
      this.reach(jack, -1, hands.x + 0.03, hands.y - 0.12 - 0.1 * beat, hands.z + 0.05, 1);
      this.gaze(jack, WELL.x, WELL_Y + 0.4, WELL.z, 0.8);
      this.pose(jack);
      this.hook(long, b);
      this.pail.visible = true;
      this.pail.quaternion.identity();
      this.pail.position.copy(b);
      this.water.visible = full;
      this.ropeTo(long, this.hand(jack, 1, grip));
    } else {
      // Unhooked into his hand, and he turns to show the child.
      const k = smooth((t - 5.0) / 0.8);
      const show = smooth((t - 5.9) / 0.7);
      jack.mesh.rotation.y = turnTo(facing, facingTo(SPOTS.jackWell, { x: 0, z: 0 }), show);
      this.hook(0.55, b);
      this.reach(jack, -1, b.x, b.y + 0.2, b.z, 1 - smooth((t - 5.5) / 0.4));
      if (show > 0.3) this.atChild(jack, show);
      this.pose(jack);
      this.hand(jack, -1, a);
      this.pail.visible = true;
      this.pail.quaternion.identity();
      this.pail.position.set(lerp(b.x, a.x, k), lerp(b.y, a.y - 0.2, k), lerp(b.z, a.z, k));
      this.water.visible = true;
      this.ropeTo(0.55);
    }

    this.at(jill, SPOTS.jillWell.x, SPOTS.jillWell.z, facingTo(SPOTS.jillWell, WELL));
    stand(jill, jill.pose, t, 2);
    if (t > 5.2) clap(jill, jill.pose, t, during(t, 5.2, 8), 2);
    this.gaze(jill, this.pail.position.x, this.pail.position.y, this.pail.position.z, 0.9);
    this.pose(jill);
  },

  /** "Jack fell down and broke his crown": he trips at the edge and tumbles to the bottom; he sits up, rubbing his head. */
  fell(t) {
    const { jack, jill } = this;
    const walkTo = TUMBLE.jack.from;
    const toEdge = [SPOTS.jackWell, SPOTS.jackFront, walkTo];
    const far = lengthOf(toEdge);
    const go = 1.4, rolls = 3.4;
    let holding = true;
    if (t < go) {
      const w = along(toEdge, (t / go) * far);
      this.at(jack, w.x, w.z, turnTo(facingTo(SPOTS.jackWell, { x: 0, z: 0 }), w.facing, t / 0.4));
      walk(jack, jack.pose, (t / go) * far, jack.gait, t, 1);
      this.pose(jack);
    } else if (t < go + rolls) {
      this.roll(jack, TUMBLE.jack, (t - go) / rolls, t, 1);
      this.pose(jack);
      holding = t < go + 0.25;
    } else {
      this.sitAt(jack, TUMBLE.jack, t, 1);
      this.rubHead(jack, t - go - rolls);
      this.pose(jack);
      holding = false;
    }

    // The pail: in his hand to the edge, then thrown up and down onto its side.
    const lets = go + 0.25, lands = lets + 0.6;
    if (holding) this.pailInHand(jack, -1, true);
    else if (t < lands) {
      const k = (t - lets) / 0.6;
      this.pailInHand(jack, -1, true);
      const from = a.copy(this.pail.position);
      const gy = heightAt(SPILL.x, SPILL.z) + 0.105;
      this.pail.position.set(lerp(from.x, SPILL.x, k), lerp(from.y, gy, k) + Math.sin(k * Math.PI) * 0.35, lerp(from.z, SPILL.z, k));
      this.pail.rotation.set((Math.PI / 2) * k, 0, 0.5 * k);
      this.water.visible = k < 0.5;
    } else this.pailSpilt();
    this.wet.visible = t > lands;
    this.wet.scale.setScalar(smooth((t - lands) / 0.6) || 0.001);
    this.wet.scale.y *= 1.5;

    // Jill watches, and puts her hands to her face.
    this.at(jill, SPOTS.jillWell.x, SPOTS.jillWell.z, turnTo(facingTo(SPOTS.jillWell, WELL), facingTo(SPOTS.jillWell, TUMBLE.jack.to), (t - go) / 0.6));
    stand(jill, jill.pose, t, 2);
    const oh = during(t, go + 0.3, 99);
    for (const s of [1, -1]) graspAt(jill, jill.pose, s, s * 0.07, jill.size.h * 0.84, 0.09, oh);
    this.gaze(jill, jack.mesh.position.x, jack.mesh.position.y + 0.3, jack.mesh.position.z, 1);
    this.pose(jill);
    this.ropeTo(0.55);
  },

  /** A hand on top of his head, rubbing: an "ow", then a smile at the child. */
  rubHead(kid, t) {
    const rub = during(t, 0.2, 2.8);
    const h = kid.size.h;
    graspAt(kid, kid.pose, 1, 0.04 + 0.03 * Math.sin(t * 9), h * 0.62, 0.04 + 0.02 * Math.cos(t * 9), rub);
    kid.pose[AT.head] += 0.15 * rub;
    if (t > 2.6) this.atChild(kid, smooth((t - 2.6) / 0.6));
  },

  /** "And Jill came tumbling after": she follows him down, and they sit side by side. */
  tumble(t) {
    const { jack, jill } = this;
    const walkTo = TUMBLE.jill.from;
    const toEdge = [SPOTS.jillWell, walkTo];
    const far = lengthOf(toEdge);
    const go = 0.8, rolls = 3.2;
    if (t < go) {
      const w = along(toEdge, (t / go) * far);
      this.at(jill, w.x, w.z, w.facing);
      walk(jill, jill.pose, (t / go) * far, jill.gait, t, 2);
    } else if (t < go + rolls) {
      this.roll(jill, TUMBLE.jill, (t - go) / rolls, t, 2);
    } else {
      this.sitAt(jill, TUMBLE.jill, t, 2);
      if (t > go + rolls + 0.4) this.gaze(jill, jack.mesh.position.x, jack.mesh.position.y + 0.4, jack.mesh.position.z, smooth((t - go - rolls - 0.4) / 0.5));
    }
    this.pose(jill);

    this.sitAt(jack, TUMBLE.jack, t, 1);
    this.rubHead(jack, t + 2.4);
    this.gaze(jack, jill.mesh.position.x, jill.mesh.position.y + 0.3, jill.mesh.position.z, smooth((t - 0.6) / 0.5));
    this.pose(jack);

    this.pailSpilt();
    this.wet.visible = true;
    this.wet.scale.set(1, 1.5, 1);
    this.ropeTo(0.55);
  },

  /** "Up they get": they stand, jump for joy and wave. Nobody is hurt. */
  fine(t) {
    const kids = [[this.jack, TUMBLE.jack, 1, 0], [this.jill, TUMBLE.jill, 2, 0.25]];
    for (const [kid, way, seed, late] of kids) {
      const s = t - late;
      if (s < 1.6) {
        this.getUp(kid, way, (s - 0.4) / 1.0, t, seed);
        if (s > 0.9) this.atChild(kid, smooth((s - 0.9) / 0.5));
      } else if (s < 2.6) {
        this.atFoot(kid, way, t, seed);
        hop(kid, kid.pose, s - 1.6, t, seed);
        this.atChild(kid);
      } else {
        this.atFoot(kid, way, t, seed);
        wave(kid, kid.pose, t + seed, during(s, 2.8, 99), seed === 1 ? 1 : -1);
        this.atChild(kid);
      }
      this.pose(kid);
    }
    this.pailSpilt();
    this.wet.visible = true;
    this.wet.scale.set(1, 1.5, 1);
    this.ropeTo(0.55);
  },

  together(t) {
    for (const [kid, way, seed] of [[this.jack, TUMBLE.jack, 1], [this.jill, TUMBLE.jill, 2]]) {
      this.atFoot(kid, way, t, seed);
      this.atChild(kid, 0.8);
      this.pose(kid);
    }
    this.pailSpilt();
    this.wet.visible = true;
    this.wet.scale.set(1, 1.5, 1);
    this.ropeTo(0.55);
  },

  bye(t) {
    for (const [kid, way, seed, s] of [[this.jack, TUMBLE.jack, 1, 1], [this.jill, TUMBLE.jill, 2, -1]]) {
      this.atFoot(kid, way, t, seed);
      wave(kid, kid.pose, t + seed * 0.3, during(t, 0.3, 99), s);
      this.atChild(kid);
      this.pose(kid);
    }
    this.pailSpilt();
    this.wet.visible = true;
    this.wet.scale.set(1, 1.5, 1);
    this.ropeTo(0.55);
  },

  /* ------------------------------------------------------------ frames -- */

  tick() {
    if (!this.jack || !this.jill) return;
    const into = stepSeconds();
    const index = Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1));
    const act = this.acts[index] ?? 'hello';
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();
    this.pail.visible = false;
    this.wet.visible = false;
    this[act](into);
  },
});
