/**
 * What the animals-and-their-young-ones lesson stands on its plain page
 * (tools/build/youngones.js):
 *
 *   lawnstand    a low oval stand, smooth pale green on top like a mown lawn,
 *                for the animals to stand on close to the child; with `glow`,
 *                a pale round of light on the page behind it
 *   softcat      a round, soft sitting cat made of simple shapes: pointed
 *                ears, big kind eyes that blink, a pink nose, whiskers, a
 *                white bib and a striped tail that sways. Made bigger-headed
 *                and smaller it is her kitten
 *   lovehearts   a few tiny soft hearts that rise from one place and fade
 *
 * The page itself is `studio` (one colour all round). The library's cats were
 * a thin dark cat filmed washing a paw, face down, and a black toy with no
 * nose or mouth: neither was a cat a small child would draw. This one is.
 *
 * Each stands on the entity's own place; the cat faces +z.
 */

import { stepSeconds } from './lesson-seconds.js';

const TURN = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

function clear(el, name) {
  const one = el.getObject3D(name);
  if (!one) return;
  one.traverse((part) => { part.geometry?.dispose(); part.material?.dispose?.(); });
  el.removeObject3D(name);
}

/* ------------------------------------------------------------- the stand -- */

AFRAME.registerComponent('lawnstand', {
  schema: {
    /** Half its width and half its depth, and how high its top is, in metres. */
    wide: { type: 'number', default: 2.2 },
    deep: { type: 'number', default: 1.4 },
    high: { type: 'number', default: 0.45 },
    /** The lawn on top, and its side, which is a deeper green at the foot. */
    color: { type: 'color', default: '#c9e9ab' },
    side: { type: 'color', default: '#a5d48a' },
    foot: { type: 'color', default: '#8fc377' },
    /** A round of light on the page behind: its radius (0: none), where its middle is from the stand's, and its colour. */
    glow: { type: 'number', default: 0 },
    glowAt: { type: 'vec3', default: { x: 0, y: 1.5, z: -2.6 } },
    glowColor: { type: 'color', default: '#f4fbff' },
  },

  init() {
    const d = this.data;
    const group = new THREE.Group();

    // The stand: turned on a lathe with a rounded shoulder, then drawn out into an oval.
    const lip = 0.05;
    const profile = [
      [0, d.high], [1 - lip * 1.4, d.high], [1 - lip * 0.6, d.high - 0.008], [1 - lip * 0.15, d.high - 0.03], [1, d.high - 0.07],
      [1.006, d.high * 0.45], [1.012, 0],
    ].map(([r, y]) => new THREE.Vector2(r, Math.max(0, y))).reverse(); // from the foot up: the lathe then faces outwards
    const shape = new THREE.LatheGeometry(profile, 96);
    const top = new THREE.Color(d.color), side = new THREE.Color(d.side), foot = new THREE.Color(d.foot);
    const spot = shape.attributes.position;
    const paint = new Float32Array(spot.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < spot.count; i += 1) {
      const y = spot.getY(i);
      if (y >= d.high - 0.009) c.copy(top);
      else c.copy(foot).lerp(side, clamp01(y / Math.max(0.01, d.high - 0.07)));
      paint.set([c.r, c.g, c.b], i * 3);
    }
    shape.setAttribute('color', new THREE.BufferAttribute(paint, 3));
    shape.scale(d.wide, 1, d.deep);
    shape.computeVertexNormals();
    const stand = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }));
    stand.receiveShadow = true;
    stand.castShadow = true;
    group.add(stand);

    if (d.glow > 0) {
      // Flat, unlit, and far enough back that nothing the lesson stands is ever behind it.
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(d.glow, 96),
        new THREE.MeshBasicMaterial({ color: d.glowColor, fog: false, toneMapped: false }),
      );
      disc.position.set(d.glowAt.x, d.glowAt.y, d.glowAt.z);
      disc.userData.castShadow = false;
      disc.castShadow = false;
      group.add(disc);
    }
    this.el.setObject3D('lawnstand', group);
  },

  highlightAnchor() { return { radius: this.data.wide, thickness: 0.04, opacity: 0 }; },

  remove() { clear(this.el, 'lawnstand'); },
});

/* --------------------------------------------------------------- the cat -- */

const ball = (r, across = 28, down = 20) => new THREE.SphereGeometry(r, across, down);

AFRAME.registerComponent('softcat', {
  schema: {
    /** How tall she sits, to the tips of her ears, in metres. */
    tall: { type: 'number', default: 0.6 },
    /** How many times bigger than a grown cat's her head is drawn: a kitten's is big. */
    head: { type: 'number', default: 1 },
    /** Her coat, the stripes on it, her bib, muzzle, paws and tail tip, and the pink of her nose and ears. */
    color: { type: 'color', default: '#ef9440' },
    stripe: { type: 'color', default: '#c9651b' },
    bib: { type: 'color', default: '#fff4e2' },
    pink: { type: 'color', default: '#f58fa2' },
    eye: { type: 'color', default: '#7cc36a' },
    /** How many degrees her head is turned to her own left (the child's right when she faces them), and tipped to that side. */
    look: { type: 'number', default: 0 },
    tip: { type: 'number', default: 0 },
    /** Which side her tail lies round: 1 her left, -1 her right. */
    tail: { type: 'number', default: 1 },
    /**
     * From this second of the step she is happy: her eyes close into two
     * smiles and her head turns `toLook` and tips `toTip` (a cat rubbing her
     * head against her kitten). -1: never.
     */
    happy: { type: 'number', default: -1 },
    toLook: { type: 'number', default: 0 },
    toTip: { type: 'number', default: 0 },
    /** A different number for each cat, so that two do not blink together. */
    seed: { type: 'number', default: 0 },
  },

  init() {
    const d = this.data;
    const coat = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.82, metalness: 0 });
    const dark = new THREE.MeshStandardMaterial({ color: d.stripe, roughness: 0.82, metalness: 0 });
    const pale = new THREE.MeshStandardMaterial({ color: d.bib, roughness: 0.85, metalness: 0 });
    const pink = new THREE.MeshStandardMaterial({ color: d.pink, roughness: 0.7, metalness: 0 });
    const ink = new THREE.MeshStandardMaterial({ color: '#2a1c14', roughness: 0.35, metalness: 0 });
    const iris = new THREE.MeshStandardMaterial({ color: d.eye, roughness: 0.3, metalness: 0 });
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.35 });
    const hair = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6, metalness: 0 });

    const add = (to, geometry, material, at, scale, turn) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...at);
      if (scale) mesh.scale.set(...scale);
      if (turn) mesh.rotation.set(...turn);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      to.add(mesh);
      return mesh;
    };

    // Everything is drawn for a cat one unit tall to her ear tips, and the whole drawn `tall` metres.
    const cat = new THREE.Group();

    // Her body: a pear, with round haunches either side and her front legs straight down in front.
    const body = new THREE.Group();
    add(body, ball(0.5), coat, [0, 0.28, -0.03], [0.54, 0.56, 0.54]);
    add(body, ball(0.5), coat, [0, 0.42, 0.01], [0.42, 0.4, 0.42]);
    for (const s of [-1, 1]) {
      add(body, ball(0.5), coat, [s * 0.18, 0.15, -0.03], [0.27, 0.3, 0.36]);
      add(body, ball(0.5), pale, [s * 0.185, 0.035, 0.13], [0.13, 0.07, 0.2]); // a hind paw peeping out
      add(body, new THREE.CylinderGeometry(0.05, 0.058, 0.26, 18), coat, [s * 0.085, 0.17, 0.185]); // a front leg, round at the shoulder
      add(body, ball(0.5), coat, [s * 0.085, 0.3, 0.178], [0.104, 0.13, 0.11]);
      add(body, ball(0.5), pale, [s * 0.085, 0.04, 0.215], [0.135, 0.085, 0.17]); // a front paw
    }
    // Her white front, from under her chin down her chest, and a soft tuft of it at the top.
    add(body, ball(0.5), pale, [0, 0.4, 0.105], [0.25, 0.34, 0.25]);
    add(body, ball(0.5), pale, [0, 0.5, 0.15], [0.2, 0.13, 0.15]);
    cat.add(body);
    this.body = body;

    // Her tail: round her side to the front, striped, with a pale tip. It sways from where it leaves her.
    const tail = new THREE.Group();
    tail.position.set(0, 0.07, -0.25);
    const s = d.tail;
    const way = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0.02), new THREE.Vector3(s * 0.17, 0, -0.03), new THREE.Vector3(s * 0.31, -0.01, 0.12),
      new THREE.Vector3(s * 0.33, 0, 0.3), new THREE.Vector3(s * 0.25, 0.03, 0.43),
    ]);
    add(tail, new THREE.TubeGeometry(way, 40, 0.048, 14), coat, [0, 0, 0]);
    for (const [from, to] of [[0.3, 0.38], [0.5, 0.58], [0.7, 0.78]]) {
      const piece = new THREE.CatmullRomCurve3(Array.from({ length: 5 }, (_, i) => way.getPoint(from + ((to - from) * i) / 4)));
      add(tail, new THREE.TubeGeometry(piece, 8, 0.0505, 14), dark, [0, 0, 0]);
    }
    const end = way.getPoint(1);
    add(tail, ball(0.5), pale, [end.x, end.y, end.z], [0.108, 0.108, 0.13]);
    cat.add(tail);
    this.tail = tail;

    // Her head, on her neck: it turns and tips there.
    const head = new THREE.Group();
    head.position.set(0, 0.56, 0.05);
    const face = new THREE.Group();
    face.scale.setScalar(d.head);
    head.add(face);
    add(face, ball(0.5, 36, 26), coat, [0, 0.17, 0.02], [0.47, 0.41, 0.42]);
    for (const e of [-1, 1]) {
      // An ear, pink inside.
      const ear = new THREE.Group();
      ear.position.set(e * 0.135, 0.325, 0.0);
      ear.rotation.set(-0.12, 0, -e * 0.3);
      add(ear, new THREE.ConeGeometry(0.078, 0.17, 20), coat, [0, 0.05, 0], [1, 1, 0.6]);
      add(ear, new THREE.ConeGeometry(0.05, 0.115, 16), pink, [0, 0.04, 0.022], [1, 1, 0.45]);
      face.add(ear);
      (this.ears ??= []).push(ear);
      // A round cheek, and three whiskers out from it.
      add(face, ball(0.5), pale, [e * 0.052, 0.1, 0.2], [0.125, 0.1, 0.1]);
      for (const up of [-1, 0, 1]) {
        add(face, new THREE.CylinderGeometry(0.0035, 0.002, 0.17, 5), hair, [e * 0.165, 0.103 + up * 0.016, 0.2], null, [0, e * 0.22, e * (Math.PI / 2 + up * 0.2)]);
      }
    }
    add(face, ball(0.5), pale, [0, 0.07, 0.185], [0.085, 0.07, 0.09]); // her chin
    add(face, ball(0.5), pink, [0, 0.128, 0.247], [0.046, 0.032, 0.03]); // her nose
    // A stripe or three on her forehead.
    for (const x of [-0.06, 0, 0.06]) {
      // Each lies along her brow, half sunk in it.
      add(face, ball(0.5, 14, 10), dark, [x, x ? 0.343 : 0.35, x ? 0.122 : 0.127], [0.03, 0.03, x ? 0.095 : 0.12], [0.52, x * 2.2, 0]);
    }
    // Her cheeks are round and full: a soft ball of fur low on each side of her face.
    for (const e of [-1, 1]) add(face, ball(0.5), coat, [e * 0.135, 0.115, 0.03], [0.24, 0.2, 0.3]);
    // Her mouth: two little curves under her nose.
    for (const e of [-1, 1]) {
      add(face, new THREE.TorusGeometry(0.024, 0.0048, 6, 14, Math.PI), ink, [e * 0.024, 0.099, 0.246], null, [Math.PI + 0.2, 0, 0]);
    }
    // Her eyes: big, round and open, a spark in each. Shut, each is a little smile.
    this.eyes = [];
    for (const e of [-1, 1]) {
      const eye = new THREE.Group();
      eye.position.set(e * 0.098, 0.195, 0.18);
      eye.rotation.set(-0.08, e * 0.3, 0);
      const open = new THREE.Group();
      add(open, ball(0.5), iris, [0, 0, 0], [0.1, 0.108, 0.06]);
      add(open, ball(0.5), ink, [0, 0, 0.012], [0.068, 0.082, 0.05]);
      add(open, ball(0.5), white, [-0.016, 0.022, 0.034], [0.026, 0.026, 0.014]);
      const shut = new THREE.Group();
      add(shut, new THREE.TorusGeometry(0.036, 0.0075, 6, 16, Math.PI), ink, [0, -0.012, 0.03]);
      shut.visible = false;
      eye.add(open, shut);
      face.add(eye);
      this.eyes.push({ open, shut });
    }
    cat.add(head);
    this.head = head;

    cat.scale.setScalar(d.tall);
    this.el.setObject3D('softcat', cat);
  },

  tick() {
    const o = this.el.object3D;
    if (!o.visible || !this.head) return;
    const d = this.data;
    const t = stepSeconds();
    const k = d.seed * 1.37;

    // How happy she is: 0, or little by little 1 from her happy second.
    const joy = d.happy < 0 ? 0 : smooth((t - d.happy) / 0.5);
    const look = d.look + (d.toLook - d.look) * joy;
    const tip = d.tip + (d.toTip - d.tip) * joy;
    this.head.rotation.set(
      Math.sin((t + k) * 0.9) * 0.03 + joy * 0.08,
      look * DEG + Math.sin((t + k) * 0.6) * 0.05 * (1 - joy),
      // Tipped to her own left for a `tip` above nothing; and when she is happy she rubs, to and fro.
      -tip * DEG + joy * Math.sin((t - d.happy) * 5) * 0.07,
      'YXZ',
    );

    // She blinks now and then; happy, her eyes stay shut in two smiles.
    const beat = (t + k * 2.1) % 3.4;
    const blink = beat > 3.22;
    for (const eye of this.eyes) {
      eye.shut.visible = joy > 0.5;
      eye.open.visible = joy <= 0.5;
      eye.open.scale.y = blink ? 0.12 : 1;
    }
    // Her ears flick, one and then the other; her tail sways; she breathes.
    this.ears.forEach((ear, i) => {
      const at = (t + k + i * 1.3) % 4.1;
      ear.rotation.x = -0.12 + (at < 0.24 ? Math.sin((at / 0.24) * Math.PI) * 0.28 : 0);
    });
    this.tail.rotation.y = Math.sin(((t + k) / 2.2) * TURN) * 0.12 * d.tail;
    this.tail.rotation.x = Math.sin(((t + k) / 1.1) * TURN) * 0.02;
    const breath = 1 + Math.sin(((t + k) / 2.8) * TURN) * 0.012;
    this.body.scale.set(1, breath, 1);
  },

  highlightAnchor() { return { radius: this.data.tall * 0.45, thickness: 0.02, opacity: 0 }; },

  remove() { clear(this.el, 'softcat'); },
});

/* ------------------------------------------------------------ the hearts -- */

/** A small plump heart, its point at the bottom, one unit wide. */
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.42);
  s.bezierCurveTo(-0.16, -0.26, -0.5, -0.02, -0.5, 0.22);
  s.bezierCurveTo(-0.5, 0.42, -0.36, 0.5, -0.24, 0.5);
  s.bezierCurveTo(-0.12, 0.5, -0.03, 0.43, 0, 0.32);
  s.bezierCurveTo(0.03, 0.43, 0.12, 0.5, 0.24, 0.5);
  s.bezierCurveTo(0.36, 0.5, 0.5, 0.42, 0.5, 0.22);
  s.bezierCurveTo(0.5, -0.02, 0.16, -0.26, 0, -0.42);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, -0.06);
  return g;
}

AFRAME.registerComponent('lovehearts', {
  schema: {
    /** How many, how wide each is, how far they rise and how long each takes, in metres and seconds. */
    count: { type: 'number', default: 3 },
    size: { type: 'number', default: 0.09 },
    rise: { type: 'number', default: 0.42 },
    life: { type: 'number', default: 1.5 },
    /** The second of the step the first one comes, and how long after it each of the others does. */
    wait: { type: 'number', default: 0 },
    every: { type: 'number', default: 0.42 },
    color: { type: 'color', default: '#ff7d9a' },
  },

  init() {
    const d = this.data;
    const group = new THREE.Group();
    const shape = heartShape();
    this.hearts = Array.from({ length: d.count }, (_, i) => {
      const mesh = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({
        color: d.color, roughness: 0.5, metalness: 0, emissive: d.color, emissiveIntensity: 0.25, transparent: true, opacity: 0,
      }));
      mesh.castShadow = false;
      mesh.userData.castShadow = false;
      mesh.visible = false;
      group.add(mesh);
      // Each goes up its own way: a little to one side, and not quite as big as the last.
      return { mesh, side: [0, -1, 1, -0.5, 0.6][i % 5] * 0.11, big: 1 - (i % 3) * 0.16 };
    });
    this.el.setObject3D('lovehearts', group);
  },

  tick() {
    const o = this.el.object3D;
    if (!o.visible || !this.hearts) return;
    const d = this.data;
    const t = stepSeconds();
    this.hearts.forEach((heart, i) => {
      const u = (t - d.wait - i * d.every) / d.life;
      const on = u > 0 && u < 1;
      heart.mesh.visible = on;
      if (!on) return;
      const size = d.size * heart.big * (0.35 + 0.65 * smooth(u / 0.25));
      heart.mesh.scale.setScalar(size);
      heart.mesh.position.set(heart.side * (0.4 + u) + Math.sin(u * 5 + i) * 0.02, d.rise * (1 - (1 - u) * (1 - u)), 0);
      heart.mesh.rotation.z = Math.sin(u * 6 + i * 2) * 0.18;
      heart.mesh.material.opacity = Math.min(smooth(u / 0.15), 1 - smooth((u - 0.6) / 0.4));
    });
  },

  highlightAnchor() { return { radius: this.data.size, thickness: 0.01, opacity: 0 }; },

  remove() {
    const one = this.el.getObject3D('lovehearts');
    if (!one) return;
    one.children[0]?.geometry.dispose();
    one.traverse((part) => part.material?.dispose?.());
    this.el.removeObject3D('lovehearts');
  },
});
