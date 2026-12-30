/**
 * The five senses lesson: what is shown on and around its child.
 *
 *   senseprop   a stool, a flower pot, a vase or a bird's perch
 *   senseshow   the light on each part as it is named, the sense seen
 *               travelling from its thing to the part, the tongue, the slice
 *               of mango, and the five round plates of the last step
 *
 * ## Why nothing is drawn round the part
 *
 * The lesson used to put a dark ring and an arrow on the child's face. A
 * ring round two eyes is a pair of spectacles; a ring round a mouth is a gag.
 * So the part is shown by light: a soft warm glow comes up on it as it is
 * named, and breathes, and small stars twinkle about it. Nothing has an edge.
 *
 * ## Why the sense is seen to travel
 *
 * "We hear with our ears" beside a bird and a boy says there is a bird and a
 * boy. Notes that leave the bird and go into the ear say what an ear is for.
 * So each sense has something small that crosses from its thing to its part:
 * sparkles from the butterfly to the eyes, notes from the sparrow to the ear,
 * waves of scent from the rose to the nose, a slice of the mango to the
 * tongue, and little hearts where the teddy is held against the cheek.
 *
 * ## The child
 *
 * The child is a model (the lesson's own object, named in `child`). A model
 * cannot move its face, so this file gives it what it lacks: eyelids, for a
 * blink now and then; an open mouth and a tongue, which comes out when it is
 * named and takes a piece of the mango; and a little life: it turns to look
 * at the butterfly, turns its ear to the bird, turns to the rose, and hugs
 * the teddy (`arms` bends its arms at the shoulder and the elbow). The parts
 * (`plan.parts`) are given in the model's own metres, and ride on it wherever
 * it turns. `plan.poses` says where the child stands and how big it is drawn
 * on a step that is not like the others (the first and the last).
 *
 * Everything is worked out from the seconds into the step
 * (lesson-seconds.js): the same on every headset, and still on Pause.
 *
 * `acts` is what is shown on each step, in step order (the tool that writes
 * the lesson, tools/build/fivesenses.js, writes it): hello, eyes, ears, nose,
 * tongue, skin, all.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 between two seconds, 0 outside them, with `soft` seconds of rise and fall inside its ends. */
const during = (t, from, to, soft = 0.35) => smooth(Math.min((t - from) / soft, (to - t) / soft));
/** Out past its place and back, as a thing that pops up does. */
const pop = (k) => { const c = clamp01(k); return c < 1 ? 1 - Math.pow(1 - c, 3) * Math.cos(c * 7) : 1; };
const rad = THREE.MathUtils.degToRad;

const quiet = (object) => {
  object.traverse((one) => { one.userData.castShadow = false; one.userData.receiveShadow = false; });
  return object;
};

/* --------------------------------------- what the things stand on and in -- */

AFRAME.registerComponent('senseprop', {
  schema: {
    /** 'stool' (a round top on a post), 'pot' (a flower pot), 'vase', or 'perch' (a post with a bar across its top). */
    kind: { type: 'string', default: 'pot' },
    /** How tall, in metres; and for a stool, how wide its top is. */
    height: { type: 'number', default: 0.2 },
    width: { type: 'number', default: 0.46 },
    color: { type: 'color', default: '#d9703d' },
    trim: { type: 'color', default: '#b9552a' },
  },

  init() {
    const { kind, height: h, width, color, trim } = this.data;
    const group = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
    const edge = new THREE.MeshStandardMaterial({ color: trim, roughness: 0.7 });
    const add = (geometry, material, x, y, z) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); group.add(m); return m; };
    if (kind === 'stool') {
      // A round top with its edge eased, on a post that goes down to the floor.
      const r = width / 2, thick = 0.05, ease = 0.012;
      add(new THREE.CylinderGeometry(r - ease, r, ease, 56), body, 0, h - ease / 2, 0);
      add(new THREE.CylinderGeometry(r, r, thick - ease, 56), body, 0, h - ease - (thick - ease) / 2, 0);
      add(new THREE.CylinderGeometry(r * 0.3, r * 0.42, h - thick, 24), edge, 0, (h - thick) / 2, 0);
    } else if (kind === 'pot') {
      add(new THREE.CylinderGeometry(h * 0.52, h * 0.36, h * 0.82, 28), body, 0, h * 0.41, 0);
      add(new THREE.CylinderGeometry(h * 0.58, h * 0.58, h * 0.2, 28), edge, 0, h * 0.9, 0);
      add(new THREE.CylinderGeometry(h * 0.5, h * 0.5, h * 0.02, 28), new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 1 }), 0, h * 1.0, 0);
    } else if (kind === 'vase') {
      // A round-bellied vase: a profile turned about its middle.
      const profile = [[0.22, 0], [0.34, 0.08], [0.42, 0.3], [0.36, 0.55], [0.2, 0.74], [0.17, 0.86], [0.24, 1]].map(([x, y]) => new THREE.Vector2(x * h, y * h));
      add(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(24), 32), body, 0, 0, 0);
      add(new THREE.TorusGeometry(h * 0.24, h * 0.03, 10, 28), edge, 0, h, 0).rotation.x = Math.PI / 2;
      add(new THREE.TorusGeometry(h * 0.405, h * 0.022, 10, 32), edge, 0, h * 0.36, 0).rotation.x = Math.PI / 2;
    } else {
      // A perch: a foot, a post, and a bar across the top for a bird to stand on.
      add(new THREE.CylinderGeometry(h * 0.3, h * 0.34, h * 0.07, 28), edge, 0, h * 0.035, 0);
      add(new THREE.CylinderGeometry(h * 0.045, h * 0.055, h * 0.95, 14), body, 0, h * 0.5, 0);
      const bar = add(new THREE.CylinderGeometry(h * 0.04, h * 0.04, h * 0.95, 14), body, 0, h * 0.98, 0);
      bar.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) add(new THREE.SphereGeometry(h * 0.055, 12, 10), edge, s * h * 0.475, h * 0.98, 0);
    }
    this.group = group;
    this.el.setObject3D('mesh', group);
  },

  remove() {
    this.group.traverse((one) => { one.geometry?.dispose(); one.material?.dispose(); });
    this.el.removeObject3D('mesh');
  },
});

/* ------------------------------------------------------- small shapes -- */

/** A sparkle: a star of four long points. One unit from middle to tip. */
function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 ? 0.3 : 1, a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

/** A heart, one unit across. */
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.48);
  s.bezierCurveTo(-0.62, -0.02, -0.56, 0.5, -0.25, 0.5);
  s.bezierCurveTo(-0.08, 0.5, 0, 0.36, 0, 0.26);
  s.bezierCurveTo(0, 0.36, 0.08, 0.5, 0.25, 0.5);
  s.bezierCurveTo(0.56, 0.5, 0.62, -0.02, 0, -0.48);
  return new THREE.ShapeGeometry(s, 10);
}

/** A note of music: a head, a stem and a flag. One unit tall. */
function noteParts() {
  const head = new THREE.CircleGeometry(0.2, 18);
  head.scale(1.25, 0.9, 1);
  head.rotateZ(rad(-20));
  head.translate(-0.12, -0.36, 0);
  const stem = new THREE.PlaneGeometry(0.07, 0.8);
  stem.translate(0.09, 0.02, 0);
  const flag = new THREE.Shape();
  flag.moveTo(0.125, 0.42); flag.quadraticCurveTo(0.42, 0.3, 0.36, 0.02); flag.quadraticCurveTo(0.3, 0.2, 0.125, 0.22); flag.closePath();
  return [head, stem, new THREE.ShapeGeometry(flag, 8)];
}

/** A wave of scent: a soft S, one unit long, lying along x. */
function waveShape() {
  const points = [];
  for (let i = 0; i <= 16; i += 1) points.push(new THREE.Vector3(i / 16 - 0.5, 0.16 * Math.sin((i / 16) * Math.PI * 2), 0));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.065, 6, false);
}

/**
 * A soft round light, drawn once: white in the middle, black at its rim.
 *
 * It is drawn onto the picture by MULTIPLYING what is under it (see `init`),
 * so the black is no light at all and needs no see-through edge.
 */
let glowPicture = null;
function glowTexture() {
  if (glowPicture) return glowPicture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, 128, 128);
  const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 63);
  fade.addColorStop(0, 'rgb(255,255,255)');
  fade.addColorStop(0.35, 'rgb(215,215,215)');
  fade.addColorStop(0.7, 'rgb(70,70,70)');
  fade.addColorStop(1, 'rgb(0,0,0)');
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  glowPicture = new THREE.CanvasTexture(canvas);
  return glowPicture;
}

/** A tongue: flat across its root, round at its tip, hanging one unit down from its root; `wide` is its half width. */
function tongueShape(wide) {
  const s = new THREE.Shape();
  s.moveTo(-wide, 0);
  s.lineTo(-wide, -1 + wide);
  s.absarc(0, -1 + wide, wide, Math.PI, Math.PI * 2, false);
  s.lineTo(wide, 0);
  s.closePath();
  return s;
}

/* ------------------------------------------------------------ the show -- */

/** What crosses from the thing to the part, for each sense that has something to cross. */
const STREAMS = {
  eyes: { shape: 'star', colors: ['#ffb300', '#ff9320', '#ffcf33'], size: 0.04, count: 7, travel: 2.4, from: 3.0, lift: 0.14, spin: 2.2 },
  ears: { shape: 'note', colors: ['#6a2fb0', '#1565c0', '#d81b60'], size: 0.085, count: 6, travel: 2.6, from: 4.3, lift: 0.16, spin: 0 },
  nose: { shape: 'wave', colors: ['#ff6f9f', '#ff94b8', '#f0518a'], size: 0.1, count: 6, travel: 3.0, from: 2.8, lift: 0.02, spin: 0 },
};
/** The parts in the order the last step says them, and the first step lights them. */
const ORDER = ['eyes', 'ears', 'nose', 'lick', 'skin'];

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
const turn = new THREE.Quaternion(), euler = new THREE.Euler();

AFRAME.registerComponent('senseshow', {
  schema: {
    /** What is shown on each step, in step order, parted by spaces. */
    acts: { type: 'string', default: 'hello eyes ears nose tongue skin all' },
    /** The id of the lesson's child. */
    child: { type: 'string', default: 'child' },
    /** Where everything is (see tools/build/fivesenses.js), as JSON. */
    plan: { type: 'string', default: '{}' },
    /** true: a dot is drawn at every part, to set them by eye. */
    dots: { type: 'boolean', default: false },
  },

  init() {
    this.acts = this.data.acts.trim().split(/\s+/);
    this.plan = JSON.parse(this.data.plan);
    this.root = new THREE.Group();
    this.el.setObject3D('mesh', this.root);

    // What rides on the child: it is given the child's own place, turn and size each moment.
    this.onChild = new THREE.Group();
    this.onChild.matrixAutoUpdate = false;
    this.root.add(this.onChild);

    const { parts = {}, glow = {}, twinkles = {} } = this.plan;
    this.warm = new THREE.Color(glow.color ?? '#fff0c8');
    /** The child's own colours, kept so that it can be dimmed about a lit part and put back. */
    this.skins = [];
    const shapes = { star: [starShape()], note: noteParts(), wave: [waveShape()], heart: [heartShape()] };
    this.shapes = shapes;

    // A soft light for each part, and small stars that twinkle about it.
    this.glows = {};
    this.twinkles = {};
    for (const [name, places] of Object.entries(parts)) {
      this.glows[name] = places.map(([x, y, z]) => {
        // What is under the light is made brighter by a share of ITSELF: skin
        // is lit, and the black of an eye stays black. A light that is added
        // on instead turns the eyes white.
        const light = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowTexture(), transparent: true, depthWrite: false, fog: false, toneMapped: false,
          blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
        }));
        light.position.set(x, y, z + 0.012);
        light.userData.size = glow[name] ?? 0.1;
        light.visible = false;
        this.onChild.add(quiet(light));
        if (this.data.dots) {
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff00ff', depthTest: false }));
          dot.position.set(x, y, z);
          this.onChild.add(quiet(dot));
        }
        return light;
      });
      this.twinkles[name] = (twinkles[name] ?? []).map(([x, y, z]) => {
        const star = new THREE.Mesh(shapes.star[0], new THREE.MeshBasicMaterial({ color: '#ffb300', side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
        star.position.set(x, y, z);
        star.visible = false;
        this.onChild.add(quiet(star));
        return star;
      });
    }

    // Eyelids, for a blink: a lid of skin over each eye, with its lashes along the bottom.
    // Once the model is in they are made of its OWN skin (see `borrowSkin`): a colour picked
    // by eye is right in one light and a patch in another.
    const lid = this.plan.lid ?? {};
    const skin = new THREE.MeshStandardMaterial({ color: lid.color ?? '#ecb898', roughness: 1, metalness: 0 });
    const lash = new THREE.MeshBasicMaterial({ color: lid.lash ?? '#5a2a1c', fog: false });
    this.skins.push({ material: skin, color: skin.color.clone() });
    this.lids = (parts.eyes ?? []).map(([x, y, z]) => {
      const one = new THREE.Group();
      const [wide, tall] = lid.size ?? [0.034, 0.027];
      const cover = new THREE.Mesh(new THREE.CircleGeometry(1, 28), skin);
      const line = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.04, 28, 1, Math.PI * 1.08, Math.PI * 0.84), lash);
      line.position.z = 0.001;
      one.add(cover, line);
      one.userData.cover = cover;
      one.scale.set(wide, tall, 1);
      one.position.set(x, y + (lid.up ?? 0), z + (lid.out ?? 0.013));
      one.visible = false;
      this.onChild.add(quiet(one));
      return one;
    });

    // The open mouth and the tongue. Both hang from the mouth, and are sized in the model's own metres.
    const [mx, my, mz] = (parts.mouth ?? [[0, 0.8, 0.12]])[0];
    const tongue = { wide: 0.02, long: 0.046, ...(this.plan.tongue ?? {}) };
    this.mouth = new THREE.Group();
    this.mouth.position.set(mx, my, mz + 0.004);
    const open = new THREE.Shape();
    open.absellipse(0, 0, tongue.wide * 1.55, tongue.wide * 1.2, Math.PI, Math.PI * 2, false);
    open.closePath();
    const dark = new THREE.Mesh(new THREE.ShapeGeometry(open, 24), new THREE.MeshBasicMaterial({ color: '#7d1f2e', fog: false }));
    const lick = new THREE.Group();
    const flesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(tongueShape(tongue.wide / tongue.long), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4, curveSegments: 16 }),
      new THREE.MeshStandardMaterial({ color: '#f7608a', roughness: 0.5 }),
    );
    const groove = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.5), new THREE.MeshBasicMaterial({ color: '#d5406c', fog: false }));
    groove.position.set(0, -0.42, 0.185);
    lick.add(flesh, groove);
    lick.position.set(0, -0.003, 0.003);
    lick.rotation.x = rad(-24);
    this.mouth.add(dark, lick);
    this.mouth.visible = false;
    this.lick = lick; this.dark = dark; this.tongueLong = tongue.long;
    this.onChild.add(quiet(this.mouth));

    // What crosses from a thing to a part.
    const flake = (shape, color) => {
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
      const one = new THREE.Group();
      for (const geometry of shapes[shape]) one.add(new THREE.Mesh(geometry, material));
      one.userData.material = material;
      one.visible = false;
      this.root.add(quiet(one));
      return one;
    };
    this.streams = {};
    for (const [name, stream] of Object.entries(STREAMS)) {
      this.streams[name] = Array.from({ length: stream.count }, (_, i) => flake(stream.shape, stream.colors[i % stream.colors.length]));
    }
    this.hearts = Array.from({ length: 6 }, (_, i) => flake('heart', ['#ff4f7b', '#ff86a6', '#ff6b6b'][i % 3]));
    this.yums = Array.from({ length: 6 }, (_, i) => flake('star', ['#ffb300', '#ff8f1f', '#ffc933'][i % 3]));

    // The slice of mango: a half moon, its round edge the peel.
    const half = new THREE.Shape();
    half.absarc(0, 0, 1, Math.PI, Math.PI * 2, false);
    half.closePath();
    const fruit = new THREE.Mesh(new THREE.ExtrudeGeometry(half, { depth: 0.2, bevelEnabled: false, curveSegments: 20 }), new THREE.MeshStandardMaterial({ color: '#ffbe2e', roughness: 0.55 }));
    fruit.position.z = -0.1;
    const peel = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: '#f08a12', roughness: 0.6 }));
    peel.rotation.z = Math.PI;
    this.slice = new THREE.Group();
    this.slice.add(fruit, peel);
    this.slice.visible = false;
    this.root.add(quiet(this.slice));

    // The five round plates of the last step.
    this.plates = (this.plan.plates ?? []).map(({ at, color, size = 0.15 }) => {
      const plate = new THREE.Group();
      const face = new THREE.Mesh(new THREE.CircleGeometry(size, 48), new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }));
      const rim = new THREE.Mesh(new THREE.RingGeometry(size * 0.985, size * 1.09, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, toneMapped: false }));
      plate.add(face, rim);
      plate.position.set(at[0], at[1], at[2]);
      plate.userData.face = face.material;
      plate.userData.color = new THREE.Color(color);
      plate.visible = false;
      this.root.add(quiet(plate));
      return plate;
    });
    this.white = new THREE.Color('#ffffff');
  },

  /**
   * The child's arms. The model has no bones, so its arms hang for ever; for
   * "we feel with our skin" its own skin is bent at the shoulder and the elbow,
   * on a copy of its shape that belongs to this lesson alone and is put away
   * with it. `much` is how far the hands have gone, from hanging (0) to the
   * places in `plan.hug` (1), and `rub` how far the far hand has stroked
   * along, in the model's own metres.
   */
  arms(much, rub = 0) {
    const hug = this.plan.hug;
    if (!hug || (!this.bent && much <= 0)) return;
    if (!this.bent) {
      const child = document.getElementById(this.data.child)?.object3D;
      let mesh = null;
      child?.traverse((one) => { if (one.isMesh && !mesh) mesh = one; });
      if (!mesh) return;
      child.updateMatrixWorld(true);
      const into = child.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
      const own = mesh.geometry, shape = own.clone();
      const place = shape.attributes.position, normal = shape.attributes.normal;
      const spin = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(into));
      const sides = [['near', 1], ['far', -1]].map(([name, s]) => {
        const shoulder = new THREE.Vector3(s * 0.095, 0.665, -0.007), elbow = new THREE.Vector3(s * 0.187, 0.53, -0.005), palm = new THREE.Vector3(s * 0.272, 0.4, 0.015);
        const upper = elbow.clone().sub(shoulder), lower = palm.clone().sub(elbow);
        const side = { name, s, shoulder, elbow, upper: upper.length(), lower: lower.length(), upperWay: upper.normalize(), lowerWay: lower.normalize(), points: [] };
        const across = new THREE.Vector3(s * -side.upperWay.y, s * side.upperWay.x, 0);
        const v = new THREE.Vector3();
        for (let i = 0; i < place.count; i += 1) {
          v.fromBufferAttribute(place, i).applyMatrix4(into);
          if (v.x * s < 0.06 || v.y > 0.74) continue;
          const from = v.clone().sub(shoulder);
          const along = from.dot(side.upperWay);
          // The side of the shirt lies close under the arm: it stays behind.
          const arm = smooth((from.dot(across) + 0.054) / 0.018) * smooth((along + 0.03) / 0.07);
          if (arm <= 0) continue;
          side.points.push({ i, at: v.clone(), way: new THREE.Vector3().fromBufferAttribute(normal, i).applyQuaternion(spin), arm, fore: arm * smooth((along - side.upper + 0.03) / 0.06) });
        }
        return side;
      });
      this.bent = { mesh, own, shape, back: into.clone().invert(), unspin: spin.clone().invert(), sides, was: '' };
      mesh.geometry = shape;
    }
    const { shape, back, unspin, sides } = this.bent;
    const key = `${much.toFixed(3)} ${rub.toFixed(4)}`;
    if (key === this.bent.was) return;
    this.bent.was = key;
    const still = new THREE.Quaternion(), hand = new THREE.Vector3(), way = new THREE.Vector3(), out = new THREE.Vector3(), knee = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
    for (const side of sides) {
      const { shoulder, elbow, upper, lower } = side;
      hand.fromArray(hug[side.name].hand);
      if (side.name === 'far') hand.y += rub;
      // Two bones to a place: the elbow goes to the side it is asked to.
      way.copy(hand).sub(shoulder);
      const far = Math.min(way.length(), (upper + lower) * 0.995);
      way.normalize();
      const down = (upper * upper - lower * lower + far * far) / (2 * far);
      out.fromArray(hug[side.name].elbow).sub(shoulder);
      out.addScaledVector(way, -out.dot(way)).normalize();
      knee.copy(way).multiplyScalar(down).addScaledVector(out, Math.sqrt(Math.max(0, upper * upper - down * down)));
      const first = new THREE.Quaternion().setFromUnitVectors(side.upperWay, w.copy(knee).normalize());
      const second = new THREE.Quaternion().setFromUnitVectors(side.lowerWay, w.copy(way).multiplyScalar(far).sub(knee).normalize());
      const one = still.clone().slerp(first, much), two = still.clone().slerp(second, much);
      const bend = elbow.clone().sub(shoulder).applyQuaternion(one).add(shoulder);
      for (const point of side.points) {
        v.copy(point.at).sub(shoulder).applyQuaternion(one).add(shoulder);
        w.copy(point.at).sub(elbow).applyQuaternion(two).add(bend);
        const share = point.arm > 0 ? point.fore / point.arm : 0;
        v.lerp(w, share);
        w.copy(point.at).lerp(v, point.arm).applyMatrix4(back);
        shape.attributes.position.setXYZ(point.i, w.x, w.y, w.z);
        v.copy(point.way).applyQuaternion(one).lerp(w.copy(point.way).applyQuaternion(two), share);
        w.copy(point.way).lerp(v, point.arm).normalize().applyQuaternion(unspin);
        shape.attributes.normal.setXYZ(point.i, w.x, w.y, w.z);
      }
    }
    shape.attributes.position.needsUpdate = true;
    shape.attributes.normal.needsUpdate = true;
  },

  /** Where a thing is now: a place in the plan, or a lesson object by its id, with a little added. */
  place(where, out) {
    if (Array.isArray(where)) return out.set(where[0], where[1], where[2]);
    const el = where?.id && document.getElementById(where.id);
    if (!el?.object3D) return out.set(0, 1.2, -1);
    el.object3D.getWorldPosition(out);
    const add = where.add ?? [0, 0, 0];
    return out.set(out.x + add[0], out.y + add[1], out.z + add[2]);
  },

  /** A part of the child as it is now, in the land's metres. `which` picks one of a pair. */
  part(name, which, out) {
    const places = this.plan.parts?.[name] ?? [[0, 0.85, 0.12]];
    const [x, y, z] = places[which % places.length];
    return out.set(x, y, z + 0.02).applyMatrix4(this.onChild.matrix);
  },

  /**
   * The eyelids are given the child's own skin: its material, and the one
   * spot of its picture that is on the brow. A ray is sent at the brow to
   * find which spot that is.
   */
  borrowSkin(child) {
    const [x, y] = this.plan.lid?.from ?? [0, 0.945];
    child.updateMatrixWorld(true);
    const from = new THREE.Vector3(x, y, 1).applyMatrix4(child.matrixWorld);
    const towards = new THREE.Vector3(0, 0, -1).transformDirection(child.matrixWorld);
    const hit = new THREE.Raycaster(from, towards).intersectObject(child, true).find((one) => one.uv && one.object.material?.map);
    if (!hit) return;
    for (const one of this.lids) {
      const { cover } = one.userData;
      const uv = cover.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i += 1) uv.setXY(i, hit.uv.x, hit.uv.y);
      uv.needsUpdate = true;
      cover.material = hit.object.material;
    }
  },

  /**
   * The light on a part, and the stars about it: `much` from 0 to 1.
   *
   * The child is dimmed a little (`plan.glow.dim`, the share of its light
   * taken away) and the part is lit back up, so the part is the brightest
   * thing on the face without being bleached. `share` is how much of that is
   * done: with 0 only the stars show.
   */
  light(name, much, t, share = 1) {
    const child = document.getElementById(this.data.child)?.object3D;
    if (!this.found && child) {
      // The model comes in its own time: look until it is there.
      child.traverse((one) => {
        for (const material of [].concat(one.material ?? [])) {
          if (!material.color || this.skins.some((skin) => skin.material === material)) continue;
          this.skins.push({ material, color: material.color.clone() });
          this.found = true;
        }
      });
      if (this.found) this.borrowSkin(child);
    }
    const dim = (this.plan.glow?.dim ?? 0.5) * share;
    const shade = 1 - dim * much;
    for (const skin of this.skins) skin.material.color.copy(skin.color).multiplyScalar(shade);
    const breath = 0.5 + 0.5 * Math.sin(t * 4.4);
    for (const [key, lights] of Object.entries(this.glows)) {
      const on = key === name && much > 0.01;
      for (const one of lights) {
        one.visible = on && dim > 0;
        if (!one.visible) continue;
        one.material.color.copy(this.warm).multiplyScalar((this.plan.glow?.bright ?? 0.085) * much * (0.85 + 0.15 * breath) * share);
        one.scale.setScalar(one.userData.size * (0.95 + 0.14 * much * breath));
      }
      this.twinkles[key].forEach((star, i) => {
        // Each in its turn: up to full size, a part turn, and gone. With no light to go with them, all at once.
        const k = !on ? 0 : share > 0 ? Math.max(0, Math.sin(t * 3.4 - i * 1.9)) : 0.8;
        star.visible = k > 0.03;
        if (!star.visible) return;
        star.scale.setScalar((this.plan.twinkle ?? 0.026) * Math.min(1, much * 1.5) * k);
        star.rotation.z = t * 0.9 + i;
      });
    }
  },

  /** How strongly a part is lit at second `t` of its own step: up as it is named, and down again before its thing does anything. */
  named(t) {
    return during(t, 0.35, 3.3, 0.5);
  },

  /** The stream of a sense, from its thing to its part. */
  flow(name, t) {
    for (const [key, flakes] of Object.entries(this.streams)) {
      const stream = STREAMS[key];
      const on = key === name && t > stream.from;
      const to = key === 'ears' ? 'hear' : key;
      const places = this.plan.parts?.[to] ?? [];
      flakes.forEach((flake, i) => {
        if (!on) { flake.visible = false; return; }
        const since = t - stream.from - (i / flakes.length) * stream.travel;
        if (since < 0) { flake.visible = false; return; }
        const u = (since % stream.travel) / stream.travel;
        this.place(this.plan.from?.[key], a);
        this.part(to, places.length > 1 ? i : 0, b);
        // A bend up on the way, and each one a little off the line of the last.
        c.lerpVectors(a, b, 0.5); c.y += stream.lift * (0.7 + 0.5 * Math.sin(i * 2.4)); c.z += 0.05;
        const k = smooth(u);
        d.copy(a).multiplyScalar((1 - k) * (1 - k)).addScaledVector(c, 2 * k * (1 - k)).addScaledVector(b, k * k);
        flake.position.copy(d);
        flake.position.y += 0.012 * Math.sin(t * 5 + i * 1.7);
        // Small as it leaves, full on the way, and smaller and smaller as it goes in: it must not sit on the face as a mark.
        flake.scale.setScalar(stream.size * (0.5 + 0.5 * Math.sin(Math.min(1, u * 2.2) * Math.PI / 2)) * (1 - 0.8 * smooth((u - 0.55) / 0.45)));
        flake.rotation.z = stream.spin ? t * stream.spin + i : (stream.shape === 'wave' ? Math.atan2(b.y - a.y, b.x - a.x) + 0.25 * Math.sin(t * 3 + i) : 0.18 * Math.sin(t * 3 + i * 2));
        flake.userData.material.opacity = Math.min(1, u / 0.1) * (1 - smooth((u - 0.84) / 0.16));
        flake.visible = true;
      });
    }
  },

  /** Little things that rise from a place and are gone: hearts by the teddy, stars either side of the mouth. */
  rise(list, where, from, t, size, spread, apart = 0, high = 0.3) {
    list.forEach((one, i) => {
      const since = t - from - i * 0.5;
      if (since < 0 || from < 0) { one.visible = false; return; }
      const u = (since % 2.6) / 2.6;
      const side = apart ? (i % 2 ? 1 : -1) * apart : 0;
      one.position.set(where.x + side + spread * Math.sin(i * 2.2 + 0.6) + 0.02 * Math.sin(t * 2 + i), where.y + 0.02 + high * u, where.z + 0.03);
      one.scale.setScalar(size * (0.5 + 0.6 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2)));
      one.rotation.z = 0.25 * Math.sin(t * 2.4 + i);
      one.userData.material.opacity = Math.min(1, u / 0.15) * (1 - smooth((u - 0.6) / 0.4));
      one.visible = true;
    });
  },

  /** The mouth and tongue: `out` from 0 (shut) to 1 (right out), `wag` its swing, `long` how far it reaches, `gape` how wide the mouth is. */
  stick(out, wag = 0, long = 1, gape = 1) {
    this.mouth.visible = out > 0.02;
    if (!this.mouth.visible) return;
    const k = pop(out);
    const open = Math.min(1, out * 1.6);
    this.dark.scale.set(open, open * gape, 1);
    const reach = this.tongueLong * Math.max(0.05, k * long);
    this.lick.scale.set(this.tongueLong * (0.9 + 0.1 * k), reach, this.tongueLong * 0.5);
    this.lick.rotation.z = wag;
  },

  tick() {
    const t = stepSeconds(), step = stepNumber();
    const act = this.acts[Math.max(0, Math.min(this.acts.length - 1, step - 1))] ?? 'hello';
    const child = document.getElementById(this.data.child)?.object3D;
    const home = { ...(this.plan.child ?? { at: [0, 0, -1], scale: 1 }), ...(this.plan.poses?.[act] ?? {}) };

    // What the child does, as a whole: a turn, a lean, a tip of the head.
    let yaw = 0, roll = 0, pitch = 0, dx = 0, dy = 0;
    const idle = Math.sin(t * 0.9);
    // It is never quite still: a model that does not move at all is a statue.
    const sway = { yaw: 1.6 * Math.sin(t * 0.8), roll: 0.9 * Math.sin(t * 1.1 + 1), dy: 0.004 * Math.sin(t * 1.7) };
    if (act === 'hello') {
      // Up it pops from below, two little jumps of hello, and then it sways.
      dy = -0.6 * (1 - pop((t - 0.1) / 0.9)) + (t > 1.1 && t < 2.3 ? 0.035 * Math.abs(Math.sin(((t - 1.1) / 1.2) * Math.PI * 2)) : 0);
      yaw = 4 * idle;
      roll = 3 * Math.sin(t * 1.3);
    } else if (act === 'eyes') {
      // It watches the butterfly go by.
      const look = smooth((t - 2.6) / 0.8);
      this.place(this.plan.from?.eyes, a);
      const towards = THREE.MathUtils.radToDeg(Math.atan2(a.x - home.at[0], Math.max(0.05, a.z - home.at[2] + 0.5)));
      yaw = THREE.MathUtils.clamp(towards * 0.45, -16, 16) * look;
      pitch = -2 * look;
    } else if (act === 'ears') {
      const listen = smooth((t - 2.8) / 0.9);
      yaw = -32 * listen;
      roll = (-4 + 1.5 * Math.sin(t * 3)) * listen;
    } else if (act === 'nose') {
      const lean = smooth((t - 2.6) / 0.9);
      const sniff = 0.5 + 0.5 * Math.sin((t - 2.6) * 2.6);
      // Turned well to the side: a nose seen from the front is skin on skin; seen from the side it stands out.
      yaw = 38 * lean; roll = -8 * lean;
      pitch = (2 + 3 * sniff) * lean;
    } else if (act === 'tongue') {
      roll = 2.5 * Math.sin(t * 2.2) * smooth((t - 4.2) / 0.6);
    } else if (act === 'skin') {
      const held = smooth((t - 3.5) / 0.6);
      roll = (-9 + 1.6 * Math.sin(t * 2.6)) * held;
      yaw = 5 * held; dx = 0.03 * held;
    } else {
      yaw = 3 * idle;
    }
    euler.set(rad(pitch), rad(yaw + sway.yaw), rad(roll + sway.roll));
    turn.setFromEuler(euler);
    // It turns about its chest, not its feet: a child that tips from the floor up is a child falling over.
    b.set(0, (this.plan.child?.pivot ?? 0.7) * home.scale, 0);
    c.copy(b).applyQuaternion(turn);
    a.set(home.at[0] + dx, home.at[1] + dy + sway.dy, home.at[2]).add(b).sub(c);
    this.onChild.matrix.compose(a, turn, b.setScalar(home.scale));
    this.onChild.updateMatrixWorld(true);
    if (child) {
      child.position.copy(a);
      child.quaternion.copy(turn);
      child.scale.setScalar(home.scale);
    }

    // The hug: up come the arms as the teddy arrives, and one hand strokes it.
    const hug = this.plan.hug;
    if (hug) {
      const holds = act === 'skin' ? smooth((t - hug.from) / (hug.to - hug.from)) : 0;
      this.arms(holds, 0.016 * Math.sin((t - hug.to) * 3.2) * holds);
    }

    // A blink, now and then: quick, and the same on every headset.
    const blink = (t + 2.1) % 3.4 < 0.14;
    for (const one of this.lids) one.visible = blink;

    // The light on the part, the stream to it, and what only one sense has.
    let lit = act, much = this.named(t), share = 1;
    let tongue = 0, wag = 0, long = 1, gape = 1;
    let hearts = -1, yum = -1;
    this.slice.visible = false;

    if (act === 'hello') {
      // Stars go over the five parts, one after another, as "five senses" is said. No part is lit: it is the child that is being met.
      much = 0; lit = ''; share = 0;
      ORDER.forEach((name, i) => {
        const k = during(t, 2.3 + i * 0.8, 3.2 + i * 0.8, 0.25);
        if (k > much) { much = k; lit = name; }
      });
    }
    // Both ears are named; then the bird sings into the one that is turned to it.
    if (act === 'ears' && t > 3.3) lit = 'hear';
    if (act === 'tongue') {
      lit = 'lick';
      // Out it comes as it is named, and wags. A piece of the mango comes up and lands on it;
      // in they both go; a chew; and out it comes again to lick the lips.
      const cut = this.plan.slice ?? {};
      const out = during(t, 0.55, 99, 0.3);
      const lands = smooth((t - 3.3) / 1.0);
      const inside = smooth((t - 5.0) / 0.45);
      const again = smooth((t - 6.4) / 0.35);
      tongue = out;
      wag = 0.3 * Math.sin(t * 5.2) * during(t, 1.0, 3.0, 0.3) + 0.5 * Math.sin((t - 6.4) * 3.4) * again;
      long = (1 - 0.92 * inside) + 0.72 * again;
      gape = 1 - 0.45 * inside * (1 - again) * (0.5 + 0.5 * Math.sin(t * 13));
      if (t > 3.3 && inside < 1) {
        this.place(cut.from, a);
        // The tip of the tongue, as it is now.
        d.set(0, -this.tongueLong * long * 0.72, 0.03);
        this.mouth.localToWorld(b.copy(d));
        c.lerpVectors(a, b, 0.5); c.y += 0.16;
        const k = lands;
        d.copy(a).multiplyScalar((1 - k) * (1 - k)).addScaledVector(c, 2 * k * (1 - k)).addScaledVector(b, k * k);
        this.slice.position.copy(d);
        this.slice.scale.setScalar((cut.size ?? 0.04) * (1 - 0.7 * inside) * Math.min(1, (t - 3.3) / 0.25));
        this.slice.rotation.z = rad(10) * Math.sin(t * 2.2) * (1 - lands);
        this.slice.visible = true;
      }
      yum = 5.6;
    }
    if (act === 'skin') hearts = 4.0;
    if (act === 'all') {
      // Each in its turn, as it is said; then all five together.
      const turns = this.plan.turns ?? [0.4, 1.3, 2.2, 3.1, 4.3];
      const last = turns[turns.length - 1] + 1.3;
      much = 0; lit = ''; share = 0.7;
      ORDER.forEach((name, i) => {
        const k = during(t, turns[i], (turns[i + 1] ?? last) + 0.15, 0.25);
        if (k > much) { much = k; lit = name; }
        const plate = this.plates[i];
        if (!plate) return;
        const shown = pop((t + 0.25 - i * 0.07) / 0.4);
        const together = 0.4 * smooth((t - last) / 0.5) * (0.5 + 0.5 * Math.sin(t * 3 - i * 0.9));
        const up = Math.max(k, together);
        plate.visible = shown > 0.01;
        plate.scale.setScalar(Math.max(0.01, shown) * (1 + 0.16 * up));
        plate.userData.face.color.copy(plate.userData.color).lerp(this.white, 0.5 * up);
      });
      if (lit === 'lick') tongue = much;
    } else {
      for (const plate of this.plates) plate.visible = false;
    }

    this.stick(tongue, wag, long, gape);
    this.light(lit, much, t, share);
    this.flow(act, t);
    if (hearts >= 0) this.rise(this.hearts, this.place(this.plan.hearts ?? [0, 1.2, -0.8], a), hearts, t, 0.05, 0.07);
    else for (const one of this.hearts) one.visible = false;
    if (yum >= 0) { this.part('mouth', 0, b); b.y += 0.02; this.rise(this.yums, b, yum, t, 0.026, 0.025, this.plan.yum ?? 0.24, 0.17); }
    else for (const one of this.yums) one.visible = false;
  },

  remove() {
    if (this.bent) { this.bent.mesh.geometry = this.bent.own; this.bent.shape.dispose(); }
    for (const skin of this.skins) skin.material.color.copy(skin.color);
    this.root.traverse((one) => { one.geometry?.dispose(); if (one.material && one.material.map !== glowPicture) one.material.dispose(); });
    for (const list of Object.values(this.shapes ?? {})) for (const geometry of list) geometry.dispose();
    this.el.removeObject3D('mesh');
  },
});
