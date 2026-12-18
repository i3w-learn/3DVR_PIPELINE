/**
 * The girl in the bedroom of the feelings lesson, and what makes her feel.
 *
 * Each step is one feeling, and the voice says what caused it. So the cause
 * HAPPENS, here, as it is said, and she answers it with her whole body:
 *
 *   happy      a gift at her feet: she jumps for joy, arms up, and claps
 *   sad        her ice cream has fallen on the floor: head down, shoulders
 *              down, rubbing her eyes, and tears run down her cheeks
 *   angry      a ball rolls in and knocks her tower of blocks down: fists
 *              on her hips, she stamps her foot and shakes her head
 *   scared     lightning flashes in the window and the room goes white: she
 *              shrinks down, hands over her face, trembling, and looks to it
 *   surprised  a jack-in-the-box springs open: she jumps back, hands to her
 *              cheeks
 *   sleepy     bedtime: a long yawn behind her hand, a stretch, rubbing her
 *              eyes, swaying, and Zs float up from her head
 *
 * Her face is a model's and cannot change; the face of each feeling is on a
 * card beside its name (feelingface.js).
 *
 * As in habitlife.js, nothing here remembers anything. Every frame she is
 * asked "it is second 2 of the step called `angry`, where are your hands?"
 * and the answer is a sum. A paused lesson holds still, a step gone back to
 * starts again, and thirty headsets agree. The things that happen (the ball,
 * the blocks, the jack) are sums of the same second.
 *
 * Where everything stands is feeling-plan.js; `acts` is what she does on
 * each step, written into the place by tools/build/feelings.js.
 *
 * What it costs: the girl is the school's girl model, about 5,900 triangles,
 * one drawing instruction. The blocks, the ball, the jack-in-the-box, the
 * splash, the tears and the Zs are small meshes of a few hundred triangles
 * each, and only one feeling's are shown at a time. One extra light, off
 * except in a flash of lightning.
 */

import { feelingPlan } from './feeling-plan.js';
import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { hop, lookAt, reach, stand, wave } from './people-moves.js';
import { AT, grasp, plant, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { flatMaterial, mergeParts, place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, with `soft` seconds of rise and fall. */
const during = (t, from, to, soft = 0.35) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/** Where on her the tears start, as parts of her height from the joint of her head: up, forward, and out to each side. */
const EYE = { up: 0.128, out: 0.074, side: 0.028 };
/** Where the Zs start: the top of her head. */
const CROWN = 0.13;

/** When the ball reaches the tower, in seconds into the angry step; and when the jack springs out of its box. */
const HIT = 1.4;
const POP = 1.6;
/** The lightning: when each flash is, in seconds into the scared step, and how long it lasts; it comes round again every `round` seconds. */
const FLASHES = { at: [0.5, 0.78, 3.4, 3.62], long: 0.13, round: 6 };

/** A part of a small thing: a geometry where it goes, in one colour. */
const part = (geometry, x, y, z, color, turned = {}) => ({ geometry, matrix: place(x, y, z, turned), color });

/** A small thing made of plain colours, as one mesh, hidden until a step wants it. */
function thing(parts, casts = true) {
  const mesh = new THREE.Mesh(mergeParts(parts), flatMaterial());
  mesh.userData.castShadow = casts;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/* -------------------------------------------------------------- things -- */

/** The colours of the blocks of the tower, bottom first. */
const BLOCKS = ['#e0352b', '#f2b705', '#2f86d6', '#3aa655', '#f27c1f', '#8a4fd1'];
const BLOCK = 0.12;

/** One wooden block, painted, its middle at 0 0 0. */
const block = (color) => thing([part(new THREE.BoxGeometry(BLOCK, BLOCK, BLOCK), 0, 0, 0, color)]);

/** A ball in two colours, so it can be seen to roll. */
function ball(r) {
  const geometry = new THREE.SphereGeometry(r, 18, 12);
  const at = geometry.getAttribute('position');
  const colour = new Float32Array(at.count * 3);
  const paints = ['#e0352b', '#ffffff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < at.count; i += 1) {
    const paint = paints[Math.floor(((Math.atan2(at.getZ(i), at.getX(i)) + Math.PI) / TAU) * 6) % 2];
    colour.set([paint.r, paint.g, paint.b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  const mesh = new THREE.Mesh(geometry, flatMaterial());
  mesh.userData.castShadow = true;
  mesh.userData.receiveShadow = false;
  mesh.visible = false;
  return mesh;
}

/** The fallen ice cream's splash: pink, melting out over the floor. */
function splash() {
  const parts = [part(new THREE.CylinderGeometry(0.2, 0.22, 0.012, 24), 0, 0.006, 0, '#f48fb1', { sx: 1.3 })];
  for (let i = 0; i < 6; i += 1) {
    const turn = (i / 6) * TAU + 0.4;
    parts.push(part(new THREE.CylinderGeometry(0.035, 0.04, 0.01, 12), Math.cos(turn) * 0.31, 0.005, Math.sin(turn) * 0.23, '#f48fb1'));
  }
  return thing(parts, false);
}

/** A jack-in-the-box: the box, its lid, the spring and the clown's head, each its own mesh. 0 0 0 is the middle of the box's foot. */
function jackInTheBox() {
  const S = 0.26;
  const group = new THREE.Group();
  const box = thing([
    part(new THREE.BoxGeometry(S, S, S), 0, S / 2, 0, '#e0352b'),
    // A yellow star-ish square on the front and a blue one on the side.
    part(new THREE.BoxGeometry(S * 0.6, S * 0.6, 0.01), 0, S / 2, S / 2 + 0.004, '#f2c400', { rz: Math.PI / 4, sx: 0.75, sy: 0.75 }),
    part(new THREE.BoxGeometry(0.01, S * 0.55, S * 0.55), S / 2 + 0.004, S / 2, 0, '#2f86d6'),
    part(new THREE.BoxGeometry(S + 0.01, 0.02, S + 0.01), 0, S - 0.01, 0, '#f2c400'),
  ]);
  // The handle that winds it, on the side.
  const crank = thing([
    part(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 6), 0.025, 0, 0, '#c9c9c9', { rz: Math.PI / 2 }),
    part(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 6), 0.05, -0.03, 0, '#c9c9c9'),
    part(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8), 0.065, -0.06, 0, '#e0352b', { rz: Math.PI / 2 }),
  ]);
  crank.position.set(S / 2, S / 2, 0);
  // The lid, hinged along its back edge.
  const lid = thing([part(new THREE.BoxGeometry(S + 0.02, 0.025, S + 0.02), 0, 0.0125, S / 2, '#2f86d6')]);
  lid.position.set(0, S, -S / 2);
  // The spring: a coil one unit tall, stretched to how far it is out.
  const coil = [];
  const turns = 7, steps = 120;
  for (let i = 0; i <= steps; i += 1) {
    const k = i / steps, turn = k * turns * TAU;
    coil.push(new THREE.Vector3(Math.cos(turn) * 0.035, k, Math.sin(turn) * 0.035));
  }
  const spring = thing([part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), steps, 0.007, 6), 0, 0, 0, '#b8b8c0')]);
  spring.position.set(0, S * 0.5, 0);
  // The clown: a face, a red nose, two eyes, a smile, a pointed hat with a bobble, and a ruff.
  const head = thing([
    part(new THREE.SphereGeometry(0.075, 18, 14), 0, 0.075, 0, '#ffe0c2'),
    part(new THREE.SphereGeometry(0.02, 10, 8), 0, 0.07, 0.074, '#e0352b'),
    part(new THREE.SphereGeometry(0.011, 8, 6), -0.026, 0.095, 0.064, '#1d1d1d'),
    part(new THREE.SphereGeometry(0.011, 8, 6), 0.026, 0.095, 0.064, '#1d1d1d'),
    part(new THREE.TorusGeometry(0.03, 0.006, 6, 16, Math.PI), 0, 0.05, 0.066, '#c0262b', { rz: Math.PI }),
    part(new THREE.ConeGeometry(0.06, 0.12, 16), 0, 0.19, 0, '#3aa655'),
    part(new THREE.SphereGeometry(0.018, 10, 8), 0, 0.255, 0, '#f2c400'),
    part(new THREE.TorusGeometry(0.06, 0.018, 8, 20), 0, 0.005, 0, '#ffffff', { rx: Math.PI / 2 }),
  ]);
  group.add(box, crank, lid, spring, head);
  return { group, box, crank, lid, spring, head, S };
}

/** A Z, flat and white, `h` tall, its middle at 0 0 0. */
function zed(h) {
  const w = h * 0.8, t = h * 0.18;
  return thing([
    part(new THREE.BoxGeometry(w, t, t * 0.6), 0, h / 2, 0, '#ffffff'),
    part(new THREE.BoxGeometry(w, t, t * 0.6), 0, -h / 2, 0, '#ffffff'),
    part(new THREE.BoxGeometry(Math.hypot(w, h) * 0.95, t, t * 0.6), 0, 0, 0, '#ffffff', { rz: Math.atan2(h, w) }),
  ], false);
}

/** The lightning outside the window: a crooked white-yellow bolt, 2.4 m tall, its foot at 0 0 0. */
function bolt() {
  const points = [[0, 2.4], [-0.25, 1.75], [0.12, 1.6], [-0.2, 0.9], [0.1, 0.8], [-0.12, 0]];
  const parts = [];
  for (let i = 1; i < points.length; i += 1) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i];
    const long = Math.hypot(x1 - x0, y1 - y0);
    parts.push(part(new THREE.BoxGeometry(0.07, long, 0.04), (x0 + x1) / 2, (y0 + y1) / 2, 0, '#fff7c2', { rz: Math.atan2(x0 - x1, y1 - y0) }));
  }
  const mesh = new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
  mesh.visible = false;
  return mesh;
}

/**
 * The rest of the bedroom: the downloaded room has a red wall and a blue
 * one, and a floor that stops short of the child. This is the wall on the
 * right, the wall behind the child, the ceiling, and the floor out to that
 * wall, in the same paint as the room's own, with a skirting board along
 * the foot of each wall. Plaster boxes, throwing no shadow, so the sun comes
 * in as if through the window wall.
 */
AFRAME.registerComponent('feelingwalls', {
  schema: {
    blue: { type: 'color', default: '#86aec6' },
    red: { type: 'color', default: '#8a1f27' },
    cream: { type: 'color', default: '#efe3cf' },
    floor: { type: 'color', default: '#dad7d0' },
  },

  init() {
    const { walls: w } = feelingPlan();
    const loader = new THREE.TextureLoader();
    const plaster = loader.load('assets/textures/plaster_color.jpg');
    plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping;
    plaster.colorSpace = THREE.SRGBColorSpace;
    plaster.repeat.set(2, 1);
    this.materials = [];
    const paint = (color, map = plaster) => {
      const material = new THREE.MeshStandardMaterial({ color, map, roughness: 0.95, metalness: 0 });
      this.materials.push(material);
      return material;
    };
    const root = new THREE.Group();
    const T = 0.16;
    const box = (wide, high, deep, x, y, z, material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(wide, high, deep), material);
      mesh.position.set(x, y, z);
      mesh.userData.castShadow = false;
      mesh.userData.receiveShadow = true;
      root.add(mesh);
      return mesh;
    };
    const across = w.right - w.left;
    const long = w.behind - w.back;
    const blue = paint(this.data.blue), red = paint(this.data.red), cream = paint(this.data.cream);
    const wood = paint(this.data.floor, null);
    const skirting = paint('#f4efe6', null);
    // The wall on the right, the whole depth of the room, and its skirting.
    box(T, w.top, long, w.right + T / 2, w.top / 2, (w.back + w.behind) / 2, blue);
    box(0.02, 0.1, long, w.right - 0.01, 0.05, (w.back + w.behind) / 2, skirting);
    // The red wall, on from where the room's own stops to the wall behind the child.
    const on = w.behind - w.front;
    box(T, w.top, on, w.left - T / 2, w.top / 2, (w.front + w.behind) / 2, red);
    // The wall behind the child, and the ceiling over everything.
    box(across + 2 * T, w.top, T, (w.left + w.right) / 2, w.top / 2, w.behind + T / 2, cream);
    box(across, 0.1, 0.02, (w.left + w.right) / 2, 0.05, w.behind - 0.01, skirting);
    box(across + 2 * T, T, long + T, (w.left + w.right) / 2, w.top + T / 2, (w.back + w.behind) / 2, paint('#f6f2ea', null));
    // The floor from the room's edge to the wall behind.
    box(across, 0.02, on, (w.left + w.right) / 2, 0.0, (w.front + w.behind) / 2, wood);
    this.root = root;
    this.el.setObject3D('walls', root);
  },

  remove() {
    this.root.traverse((object) => object.isMesh && object.geometry.dispose());
    for (const material of this.materials) material.dispose();
    this.el.removeObject3D('walls');
  },
});

AFRAME.registerComponent('feelinglife', {
  schema: {
    /** What she does on each step, in step order (the methods of that name below). */
    acts: { type: 'string', default: 'hello happy sad angry scared surprised sleepy ask' },
  },

  init() {
    this.plan = feelingPlan();
    this.acts = this.data.acts.split(/\s+/).filter((act) => typeof this[act] === 'function');
    this.undo = new THREE.Matrix4();
    const { cause, window: pane } = this.plan;

    const root = new THREE.Group();
    this.root = root;

    // The tower and the ball that knocks it down.
    this.blocks = BLOCKS.map((color) => { const mesh = block(color); root.add(mesh); return mesh; });
    this.ball = ball(0.09);
    root.add(this.ball);
    // Where the ice cream fell.
    this.splash = splash();
    this.splash.position.set(cause.x - 0.05, 0.005, cause.z + 0.06);
    root.add(this.splash);
    // The jack-in-the-box.
    this.jack = jackInTheBox();
    this.jack.group.position.set(cause.x, 0, cause.z);
    this.jack.group.rotation.y = -0.35;
    root.add(this.jack.group);
    // Tears, two at a time, and the Zs of a sleepy head.
    this.tears = [0, 1, 2, 3].map(() => {
      const mesh = thing([part(new THREE.SphereGeometry(0.012, 10, 8), 0, 0, 0, '#5ec4ff', { sy: 1.5 })], false);
      root.add(mesh);
      return mesh;
    });
    this.zeds = [0.11, 0.085, 0.065].map((h) => { const mesh = zed(h); root.add(mesh); return mesh; });
    // The lightning: a bolt in the sky past the window, and a white light that fills the room when it strikes.
    this.bolt = bolt();
    this.bolt.position.set(pane.x - 3.2, 0.6, pane.z - 0.4);
    this.bolt.rotation.y = Math.PI / 2;
    root.add(this.bolt);
    this.flash = new THREE.HemisphereLight('#eef4ff', '#c9d4ff', 0);
    root.add(this.flash);

    this.el.setObject3D('life', root);

    fetchModels(this.el.sceneEl, ['girl']).then((models) => {
      if (this.left) return;
      const { girl } = this.plan;
      // In her own clothes, as at home; `wear` and `skin` are for when she has to be drawn.
      this.girl = person(models, { kind: 'girl', height: girl.height, own: {}, wear: { top: '#f2c84b', bottom: '#2f9a7a' }, skin: '#b9825a' }, true);
      root.add(this.girl.mesh);
      // Said again, so the shadows are set on her now she has arrived.
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    this.girl?.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      if (object.material !== flatMaterial()) object.material.dispose();
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------------ helpers -- */

  /** Standing on her spot, facing the child, at ease. */
  stood(t) {
    const made = this.girl, { girl } = this.plan;
    made.mesh.position.set(girl.x, 0.01, girl.z);
    made.mesh.rotation.y = girl.facing;
    stand(made, made.pose, t, 0.7);
    return made.pose;
  },

  /** Turn her head to a place in the room (`y` how high), `much` of the way. */
  gaze(x, y, z, much = 1) {
    const made = this.girl, p = made.pose;
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    lookAt(p, dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing), y - (at.y + made.size.h * 0.9 + p[AT.y]), much);
  },

  /** Look at the child watching. */
  atChild(much = 1) { this.gaze(0, 1.15, 0, much); },

  /** Look down at the thing beside her. */
  atCause(much = 1, y = 0.1) { this.gaze(this.plan.cause.x, y, this.plan.cause.z, much); },

  /** A hand to a height on her own body (`y` as a part of her height), `x` across and `z` in front, in parts of her height too. */
  hand(s, x, y, z, much = 1, elbowOut = 0.55) {
    const made = this.girl, { h } = made.size;
    grasp(made, made.pose, s, s * x * h, y * h - made.rest[1] - made.chestUp, z * h, much, elbowOut);
  },

  /** Down onto bent knees (`much` of her height), the feet staying where they are. */
  crouch(much) {
    const made = this.girl, p = made.pose, { h, hipWide, ankle } = made.size;
    p[AT.y] -= much * h;
    plant(made, p, 1, hipWide * 1.08, ankle, 0);
    plant(made, p, -1, -hipWide * 1.08, ankle, 0);
  },

  /** Lean from the hips (back, if less than nought), the feet staying where they are. */
  lean(much) {
    const made = this.girl, p = made.pose, { h, hipWide, ankle } = made.size;
    p[AT.lean] += much;
    p[AT.z] -= much * h * 0.09;
    plant(made, p, 1, hipWide * 1.08, ankle, 0);
    plant(made, p, -1, -hipWide * 1.08, ankle, 0);
  },

  /** Put her in her pose, and work out where that leaves her bones. */
  pose() {
    strike(this.girl);
    this.girl.mesh.updateWorldMatrix(true, true);
  },

  /** A place on her head, in the room: `up`, `out` (in front) and `across`, in parts of her height from the joint of her head. */
  onHead(up, out, across, into) {
    const made = this.girl, head = made.bones.head, h = made.size.h;
    return into.set(across * h, up * h, out * h).applyMatrix4(head.matrixWorld).applyMatrix4(this.undo);
  },

  /* ---------------------------------------------------------- the steps -- */

  /** "Hello kids!": she waves at the child. */
  hello(t) {
    this.stood(t);
    wave(this.girl, this.girl.pose, t, 1, 1);
    this.atChild(0.9);
    this.pose();
  },

  /** "She got a gift. She feels happy!": she looks at the gift, then jumps for joy with her arms up, and claps. */
  happy(t, into) {
    const made = this.girl, p = made.pose;
    const jumps = into > 0.9 && into < 4.5;
    if (jumps) {
      hop(made, p, ((into - 0.9) % 0.9) / 0.9, t, 0.7);
      // Both arms up the whole time she jumps, hands waving.
      for (const s of [1, -1]) reach(made, p, t + s, during(into, 0.9, 4.5, 0.3), s);
    } else this.stood(t);
    made.mesh.position.set(this.plan.girl.x, 0.01, this.plan.girl.z);
    made.mesh.rotation.y = this.plan.girl.facing;
    if (into <= 0.9) this.atCause(1 - smooth(into - 0.5));
    else this.atChild(0.8);
    if (!jumps && into >= 4.5) {
      // Clapping: hands meeting in front of her chest, twice a second.
      const apart = Math.abs(Math.sin((into - 4.5) * Math.PI * 2.2)) ** 0.6;
      for (const s of [1, -1]) this.hand(s, 0.025 + 0.085 * apart, 0.74, 0.2, smooth((into - 4.5) / 0.3), 0.8);
    }
    this.pose();
  },

  /** "Her ice cream fell down. She feels sad.": head and shoulders down, rubbing her eyes, and tears running down. */
  sad(t, into) {
    const made = this.girl, p = this.stood(t);
    const low = smooth(into / 0.8);
    p[AT.chest] += 0.16 * low;
    p[AT.head] += 0.28 * low;
    this.lean(0.06 * low);
    // Shoulders forward, arms hanging; now and then one hand comes up to rub an eye.
    p[AT.armR + 1] = 0.04; p[AT.armL + 1] = 0.04;
    const rub = during(into % 5, 1.2, 3.6, 0.4);
    const round = Math.sin(into * 9) * 0.012;
    this.hand(1, 0.05 + round, 0.88, 0.085 + round, rub, 0.3);
    this.atCause(0.35 * low + 0.0);
    p[AT.head] += 0.12 * low;
    this.pose();
    this.weep(into);
  },

  /** "The ball knocked down her tower. She feels angry!": watching the tower, then fists on her hips, stamping and shaking her head. */
  angry(t, into) {
    const made = this.girl, p = this.stood(t);
    const cross = smooth((into - HIT - 0.3) / 0.4);
    if (into < HIT + 0.3) {
      // Watching the tower, a hand out to it as the ball comes.
      this.atCause(1, 0.35);
      this.hand(1, 0.25, 0.55, 0.22, during(into, 0.6, HIT + 0.4, 0.3));
    } else {
      // Fists on her hips, elbows out; her head shakes, and every so often a foot comes down hard.
      for (const s of [1, -1]) this.hand(s, 0.165, 0.52, -0.02, cross, 1.6);
      p[AT.chest] += 0.08 * cross;
      p[AT.head] += -0.04 * cross;
      const shake = during((into - HIT) % 2.4, 0.4, 1.4, 0.15);
      p[AT.head + 1] += 0.28 * shake * Math.sin(into * 16);
      const k = ((into - HIT - 0.6) % 1.2) / 1.2;
      const stamp = into > HIT + 0.6 ? Math.sin(Math.PI * clamp01(k / 0.6)) ** 1.5 : 0;
      const { h, hipWide, ankle } = made.size;
      plant(made, p, 1, hipWide * 1.08, ankle + h * 0.09 * stamp, h * 0.02 * stamp, 0.2 * stamp);
      p[AT.y] -= h * 0.012 * stamp;
    }
    this.pose();
    this.tower(into);
  },

  /** "Thunder and lightning! She feels scared.": down on bent knees, hands over her face, trembling, looking to the window. */
  scared(t, into) {
    const made = this.girl, p = this.stood(t);
    const fright = smooth((into - FLASHES.at[0]) / 0.25);
    this.crouch(0.08 * fright);
    this.lean(-0.05 * fright);
    p[AT.x] += 0.004 * made.size.h * Math.sin(into * 47) * fright;
    p[AT.chest] += 0.1 * fright;
    // Her hands over her face, peeping between her fingers.
    for (const s of [1, -1]) this.hand(s, 0.045, 0.89, 0.1, fright, 0.7);
    const { window: pane } = this.plan;
    this.gaze(pane.x, 1.5, pane.z, 0.65 * fright);
    p[AT.head + 2] += 0.08 * fright;
    this.pose();
    this.lightning(into);
  },

  /** "A toy jumped out of the box! She feels surprised!": she leans to look at the box; it springs open; she jumps back, hands to her cheeks. */
  surprised(t, into) {
    const made = this.girl, p = this.stood(t);
    const jump = smooth((into - POP) / 0.25);
    if (into < POP) {
      this.lean(0.12 * smooth(into / 0.6));
      this.atCause(1, 0.2);
    } else {
      // Back on her heels, a little hop, hands flying up to her cheeks, her eyes on the jack.
      const hopUp = Math.sin(Math.PI * clamp01((into - POP) / 0.35)) * 0.03 * made.size.h;
      p[AT.y] += hopUp;
      this.lean(-0.12 * jump);
      for (const s of [1, -1]) this.hand(s, 0.075, 0.86, 0.09, jump, 1.0);
      this.atCause(1, 0.6);
      p[AT.head] -= 0.12 * jump;
    }
    this.pose();
    this.jackOut(into);
  },

  /** "It is bedtime. She feels sleepy.": a long yawn behind her hand with the other arm stretched up, then rubbing her eyes; her head droops; Zs float up. */
  sleepy(t, into) {
    const made = this.girl, p = this.stood(t);
    const k = into % 7;
    const yawn = during(k, 0.4, 2.8, 0.5);
    const rubs = during(k, 3.2, 5.6, 0.4);
    p[AT.tilt] += 0.04 * Math.sin(into * 1.1);
    p[AT.chest + 2] += 0.05 * Math.sin(into * 1.1);
    p[AT.head] += 0.22 * (1 - yawn) - 0.18 * yawn;
    p[AT.head + 2] += 0.14 * (1 - yawn);
    // The yawn: one hand at her mouth, the other arm up in a stretch.
    this.hand(1, 0.02, 0.85, 0.1, yawn, 0.5);
    reach(made, p, t, yawn * 0.9, -1);
    // Rubbing her eyes with both fists.
    const round = Math.sin(into * 10) * 0.012;
    for (const s of [1, -1]) this.hand(s, 0.05 + s * round, 0.9 + round, 0.085, rubs, 0.6);
    this.pose();
    this.drift(into);
  },

  /** "How do you feel today?": she looks at the child, and waves a little. */
  ask(t, into) {
    this.stood(t);
    wave(this.girl, this.girl.pose, t, during(into % 6, 0.5, 3.5, 0.5), 1);
    this.atChild(0.9);
    this.pose();
  },

  /* ------------------------------------------------- what happens to things -- */

  /** Tears from each eye, down her cheeks, one after another. */
  weep(into) {
    if (into < 0.9) return;
    this.tears.forEach((tear, i) => {
      const s = i % 2 ? 1 : -1;
      const k = ((into - 0.9 + i * 0.45) % 1.3) / 1.3;
      tear.visible = k < 0.92;
      this.onHead(EYE.up - k * 0.05, EYE.out + 0.004 * k, s * EYE.side, tear.position);
    });
  },

  /** The tower of blocks, and the ball that rolls in from the child's right and knocks it down at `HIT`. */
  tower(into) {
    const { cause } = this.plan;
    const from = { x: cause.x + 1.9, z: cause.z + 0.15 };
    const rolled = smooth(into / HIT) * 0.25 + clamp01(into / HIT) * 0.75;
    const ball = this.ball;
    ball.visible = true;
    if (into < HIT) {
      ball.position.set(from.x + (cause.x + 0.14 - from.x) * rolled, 0.09, from.z + (cause.z - from.z) * rolled);
      ball.rotation.z = (rolled * 1.9) / 0.09;
    } else {
      // It bounces back off the tower a little way and stops.
      const back = 1 - (1 - clamp01((into - HIT) / 1.2)) ** 2;
      ball.position.set(cause.x + 0.14 + back * 0.35, 0.09, cause.z + back * 0.06);
      ball.rotation.z = 1.9 / 0.09 - back * 4;
    }
    this.blocks.forEach((mesh, i) => {
      mesh.visible = true;
      const y0 = BLOCK / 2 + i * BLOCK;
      if (into < HIT) {
        mesh.position.set(cause.x, y0, cause.z);
        mesh.rotation.set(0, i * 0.12, 0);
        return;
      }
      // Each block is thrown away from the ball (to the child's left), the higher ones further, and falls to the floor.
      const u = into - HIT - i * 0.03;
      const vx = -(0.5 + i * 0.22), vz = (i % 2 ? 0.35 : -0.25) * (0.6 + i * 0.1), vy = 0.3 + i * 0.05;
      const land = (vy + Math.sqrt(vy * vy + 2 * 9.8 * (y0 - BLOCK / 2))) / 9.8;
      const k = Math.max(0, Math.min(u, land));
      mesh.position.set(cause.x + vx * k, Math.max(BLOCK / 2, y0 + vy * k - 4.9 * k * k), cause.z + vz * k);
      const spin = Math.min(1, k / Math.max(land, 0.01));
      mesh.rotation.set(spin * (i % 2 ? 1.57 : 0), i * 0.12 + spin * (0.4 + i * 0.3), spin * (i % 3 === 0 ? -1.57 : 0));
    });
  },

  /** Lightning in the window: a bolt in the sky and the room flashing white. */
  lightning(into) {
    const k = into % FLASHES.round;
    const on = FLASHES.at.some((at) => k >= at && k < at + FLASHES.long);
    this.bolt.visible = on;
    this.flash.intensity = on ? 2.4 : 0;
  },

  /** The jack-in-the-box: the handle turning, then the lid flies open and the clown springs up and bobs. */
  jackOut(into) {
    const { group, box, crank, lid, spring, head, S } = this.jack;
    group.visible = true;
    for (const mesh of [box, crank, lid, spring, head]) mesh.visible = true;
    crank.rotation.x = into < POP ? -into * 7 : -POP * 7;
    const u = into - POP;
    lid.rotation.x = -2.1 * smooth(u / 0.12);
    // How far out the spring is: shot up, overshooting and settling, as a spring does.
    const out = u <= 0 ? 0 : 0.3 * (1 - Math.exp(-5 * u) * Math.cos(13 * u));
    spring.visible = out > 0.01;
    spring.scale.set(1, Math.max(0.001, out + S * 0.4), 1);
    head.position.set(0.02 * Math.sin(u * 9) * Math.exp(-0.8 * Math.max(0, u)), S * 0.5 + out + S * 0.4, 0);
    head.rotation.z = u > 0 ? 0.25 * Math.sin(u * 7) * Math.exp(-0.6 * u) : 0;
    head.visible = u > 0;
  },

  /** Zs floating up from her head, one after another, growing as they go. */
  drift(into) {
    if (into < 1) return;
    this.zeds.forEach((mesh, i) => {
      const k = ((into - 1 + i * 0.9) % 2.7) / 2.7;
      mesh.visible = true;
      this.onHead(CROWN, 0.02, 0.05, mesh.position);
      mesh.position.x += 0.12 + k * 0.28;
      mesh.position.y += 0.05 + k * 0.5;
      mesh.position.z += 0.05;
      mesh.scale.setScalar(0.6 + k * 0.8);
      mesh.rotation.z = 0.25 * Math.sin(k * 5);
      if (k > 0.9) mesh.visible = false;
    });
  },

  tick() {
    if (!this.girl) return;
    const t = lessonSeconds();
    const into = stepSeconds();
    const act = this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))] ?? 'hello';
    this.root.updateWorldMatrix(true, false);
    this.undo.copy(this.root.matrixWorld).invert();

    // Nothing that happens is shown until its step says so.
    for (const mesh of [...this.blocks, this.ball, this.splash, ...this.tears, ...this.zeds, this.bolt]) mesh.visible = false;
    this.jack.group.visible = false;
    this.flash.intensity = 0;
    this.splash.visible = act === 'sad';

    this[act](t, into);
  },
});
