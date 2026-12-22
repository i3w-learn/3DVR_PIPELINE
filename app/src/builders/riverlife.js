/**
 * What lives on the river (app/stages/river.json).
 *
 *   riverlife   fish that leap and leave rings, two ducks paddling, egrets
 *               on the sand bar, dragonflies over the lily pads, butterflies,
 *               birds going over, a kite over the village, washing on a
 *               line, and two children at the far steps who hop when they
 *               see the boat coming
 *
 * A river with nothing alive on it is a photograph of a river. A child of
 * four looks round, and each of these is something to find: none of them is
 * named by the lesson, and none is in the way of what the lesson points at.
 *
 * ## The same on every headset
 *
 * Nothing here is left to chance. Every creature is somewhere that depends
 * only on the lesson's clock: how many seconds since the lesson began, were
 * every step to run its full time. Each headset is told when a step begins
 * (`lesson-step`), so twenty children see the same fish leap at the same
 * moment, and the teacher can say "did you see the fish?".
 *
 * ## Cheap
 *
 * Everything winged is one flat shape drawn many times (the wings of all the
 * dragonflies are one instruction to the graphics chip, and so are all the
 * butterflies' and all the birds'). The ducks and the children are models
 * the land's file stands in place; this only moves them.
 */
import { seeded } from './random.js';
import { painted, lumped } from './riverland.js';
import { RIVER, RIDE, LIFE, groundHeight } from './river-plan.js';

const TAU = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);

/** A number between 0 and 1 that is always the same for the same `n`: chance, without chance. */
const dice = (n, salt = 0) => {
  const s = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const ease = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** How far across the river the boat has got, `seconds` into the lesson, if every step runs its full time. */
function boatAt(seconds, firstStep = 9.5) {
  const t = seconds - firstStep;
  if (t <= 0) return 0;
  const gone = t < RIDE.ease ? (RIDE.pace * t * t) / (2 * RIDE.ease) : RIDE.pace * (t - RIDE.ease / 2);
  return -Math.min(RIDE.end, gone);
}

/* ----------------------------------------------------------- the shapes -- */

/** A river fish: a silver spindle, dark along the back, with a forked tail. Its nose is at +z. */
function fishShape() {
  const body = new THREE.SphereGeometry(1, 10, 7);
  body.scale(0.052, 0.085, 0.21);
  const p = body.getAttribute('position');
  const tint = [];
  for (let i = 0; i < p.count; i += 1) {
    // Narrower to the tail than to the head.
    const z = p.getZ(i);
    if (z < 0) { p.setX(i, p.getX(i) * (1 + z * 2.6)); p.setY(i, p.getY(i) * (1 + z * 2.2)); }
    const back = Math.min(1, Math.max(0, p.getY(i) / 0.085 * 0.5 + 0.5));
    tint.push(0.78 - 0.5 * back, 0.8 - 0.42 * back, 0.76 - 0.5 * back);
  }
  body.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  const fin = (points, colour) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    return { geometry: g, color: new THREE.Color(colour) };
  };
  return lumped([
    { geometry: body },
    fin([0, 0, -0.17, 0, 0.1, -0.31, 0, 0, -0.26, 0, 0, -0.17, 0, 0, -0.26, 0, -0.1, -0.31], '#6f7a5c'),
    fin([0, 0.07, 0.04, 0, 0.13, -0.05, 0, 0.06, -0.09], '#6f7a5c'),
  ]);
}

/**
 * An egret, in two pieces: the bird that stands, and the neck and head that
 * it dips to the water. White, with a yellow bill and black legs. A metre
 * tall; it looks along +z.
 */
function egretShapes() {
  const white = new THREE.Color('#f3f2ea'), bill = new THREE.Color('#e2b33a'), leg = new THREE.Color('#2a2a26');
  const body = new THREE.SphereGeometry(1, 10, 8);
  body.scale(0.085, 0.1, 0.2);
  body.rotateX(-0.42);
  body.translate(0, 0.56, -0.03);
  const tail = new THREE.ConeGeometry(0.05, 0.2, 6);
  tail.rotateX(-Math.PI / 2 - 0.5);
  tail.translate(0, 0.47, -0.22);
  const legs = [-0.03, 0.03].map((x) => {
    const g = new THREE.CylinderGeometry(0.009, 0.009, 0.5, 5);
    g.translate(x, 0.25, -0.02);
    return { geometry: g, color: leg };
  });
  const stands = lumped([{ geometry: body, color: white }, { geometry: tail, color: white }, ...legs]);

  // The neck is drawn from where it joins the body, so it can be tipped there.
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.09, 0.09), new THREE.Vector3(0, 0.2, 0.035), new THREE.Vector3(0, 0.3, 0.07),
  ]);
  const neck = new THREE.TubeGeometry(curve, 8, 0.02, 6, false);
  const head = new THREE.SphereGeometry(1, 8, 6);
  head.scale(0.027, 0.027, 0.045);
  head.translate(0, 0.31, 0.095);
  const beak = new THREE.ConeGeometry(0.011, 0.13, 5);
  beak.rotateX(Math.PI / 2);
  beak.translate(0, 0.305, 0.195);
  const dips = lumped([{ geometry: neck, color: white }, { geometry: head, color: white }, { geometry: beak, color: bill }]);
  return { stands, dips, joint: new THREE.Vector3(0, 0.64, 0.12) };
}

/** A wing: a flat shape a metre long from its root, to be drawn many times. */
function wingShape() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, 1, 0, -0.5, 0, 0, 0.5, 1, 0, 0.5], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  return g;
}

/** Half a butterfly, white with a dark edge and spots: the colour comes from each butterfly. */
function butterflyPicture() {
  return painted(64, 64, (ctx, W, H) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    // Fore wing and hind wing, joined at the body (the left edge).
    ctx.moveTo(0, H * 0.5);
    ctx.bezierCurveTo(W * 0.3, H * 0.02, W * 1.02, H * 0.0, W * 0.96, H * 0.36);
    ctx.bezierCurveTo(W * 0.9, H * 0.5, W * 0.6, H * 0.52, W * 0.5, H * 0.55);
    ctx.bezierCurveTo(W * 0.86, H * 0.62, W * 0.8, H * 1.0, W * 0.45, H * 0.96);
    ctx.bezierCurveTo(W * 0.2, H * 0.9, W * 0.05, H * 0.7, 0, H * 0.5);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.strokeStyle = '#2a2018';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#2a2018';
    for (const [x, y, r] of [[0.74, 0.2, 4.5], [0.56, 0.32, 3], [0.55, 0.78, 3.6]]) { ctx.beginPath(); ctx.arc(W * x, H * y, r, 0, TAU); ctx.fill(); }
  });
}

/** A water pot: round in the belly, narrow at the neck, with a lip. */
function potShape(size) {
  const g = new THREE.LatheGeometry([
    [0.001, 0], [0.11, 0.01], [0.2, 0.09], [0.225, 0.2], [0.19, 0.31], [0.11, 0.37], [0.1, 0.41], [0.135, 0.44],
  ].map(([x, y]) => new THREE.Vector2(x * size, y * size)), 12);
  return g;
}

/* -------------------------------------------------------------- the life -- */

/** Where the dragonflies keep station: over each raft of lily pads and by the reeds of the sand bar. [x, height over the water, z] */
const HAUNTS = [
  [[-3.6, 0.35, -1.9], [-2.4, 0.5, -0.9], [-4.6, 0.28, -1.2], [-3.0, 0.7, -2.6]],
  [[-4.4, 0.4, -2.3], [-3.3, 0.3, -1.3], [-2.2, 0.55, -2.2], [-5.2, 0.6, -1.5]],
  [[8.6, 0.5, -10.4], [10.2, 0.8, -11.2], [7.2, 0.35, -10.9], [9.4, 0.4, -9.8]],
  [[12.4, 0.45, -26.4], [13.4, 0.7, -27.2], [11.4, 0.35, -26.9], [12.9, 0.3, -25.8]],
];

/** Where each butterfly wanders: [x, height over the ground there, z, how wide it roams]. */
const ROAMS = [[-6.2, 1.1, -30.6, 2.4], [10.8, 0.9, -32.2, 2.0], [-1.4, 1.3, -31.2, 1.6]];

/** The washing on the line: the colours of five cloths, and how long each hangs. */
const WASHING = [['#cf3348', 1.25], ['#efb22c', 0.95], ['#f4efe4', 0.8], ['#2d7fb8', 1.3], ['#3d9d68', 1.0]];
const LINE = { from: [10.9, -33.5], to: [14.9, -34.5], high: 2.3 };

/** The kite: where it rides, and the hand that holds its string (the boy's, on the steps). */
const KITE = { at: [7.5, 12.6, -42], size: 1.25 };

AFRAME.registerComponent('riverlife', {
  init() {
    this.clock = 0;
    this.stage = this.el.parentNode;
    this.onStep = (event) => { this.clock = event.detail.at; };
    this.stage.addEventListener('lesson-step', this.onStep);

    this.owned = [];
    const keep = (thing) => { this.owned.push(thing); return thing; };
    const group = new THREE.Group();
    const plain = (options) => keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, ...options }));
    const quiet = (mesh) => { mesh.userData.castShadow = false; mesh.frustumCulled = false; return mesh; };

    // The fish.
    this.fish = quiet(new THREE.Mesh(keep(fishShape()), plain({ roughness: 0.3, metalness: 0.25, side: THREE.DoubleSide })));
    this.fish.visible = false;
    group.add(this.fish);

    // The egrets: two on the sand bar, one in the shallows past the far reeds.
    const { stands, dips, joint } = egretShapes();
    keep(stands); keep(dips);
    const feathers = plain({ roughness: 0.9 });
    const [bar, spit] = RIVER.shoal;
    this.egrets = [
      [bar[0] - 1.6, bar[1] + 0.25, 2.4, 1.0, 0], [spit[0] + 0.5, spit[1] - 0.1, -1.1, 0.9, 3.1], [14.6, -28.6, 0.6, 0.96, 5.7],
    ].map(([x, z, facing, size, lead]) => {
      const bird = new THREE.Group();
      bird.position.set(x, Math.max(groundHeight(x, z), RIVER.level - 0.22), z);
      bird.rotation.y = facing;
      bird.scale.setScalar(size);
      const neck = quiet(new THREE.Mesh(dips, feathers));
      neck.position.copy(joint);
      bird.add(quiet(new THREE.Mesh(stands, feathers)), neck);
      group.add(bird);
      return { bird, neck, facing, lead };
    });

    // Everything winged.
    const wing = keep(wingShape());
    const flock = (count, material) => {
      const mesh = quiet(new THREE.InstancedMesh(wing, material, count));
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      group.add(mesh);
      return mesh;
    };
    this.gauze = flock(HAUNTS.length * 4 + 4, keep(new THREE.MeshBasicMaterial({ color: '#f2f6f8', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })));
    const slim = new THREE.CylinderGeometry(0.0045, 0.0028, 0.085, 5);
    slim.rotateX(Math.PI / 2);
    this.bodies = quiet(new THREE.InstancedMesh(keep(slim), keep(new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.5 })), HAUNTS.length + 1));
    this.bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ['#c8322e', '#2f7fd0', '#d0672a', '#2aa7a0', '#c8322e'].forEach((c, i) => this.bodies.setColorAt(i, new THREE.Color(c)));
    group.add(this.bodies);

    this.flutter = flock((ROAMS.length + 1) * 2, keep(new THREE.MeshStandardMaterial({ map: keep(butterflyPicture()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 })));
    ['#f09a1e', '#f6e36a', '#f4f4f0', '#f09a1e'].forEach((c, i) => { const colour = new THREE.Color(c); this.flutter.setColorAt(i * 2, colour); this.flutter.setColorAt(i * 2 + 1, colour); });
    this.flutter.instanceColor.needsUpdate = true;

    this.BIRDS = 7;
    this.birds = flock(this.BIRDS * 2, keep(new THREE.MeshBasicMaterial({ color: '#4a4f55', side: THREE.DoubleSide })));

    // The kite, its tail, and its string.
    const diamond = new THREE.BufferGeometry();
    diamond.setAttribute('position', new THREE.Float32BufferAttribute([
      0, 0, 0, 0, 0.5, 0, -0.42, 0.08, 0,
      0, 0, 0, 0.42, 0.08, 0, 0, 0.5, 0,
      0, 0, 0, -0.42, 0.08, 0, 0, -0.5, 0,
      0, 0, 0, 0, -0.5, 0, 0.42, 0.08, 0,
      // Two bows on the tail.
      0, -0.5, 0, -0.08, -0.74, 0, 0.08, -0.74, 0,
      0, -0.74, 0, -0.07, -0.98, 0, 0.07, -0.98, 0,
    ], 3));
    const red = [0.86, 0.16, 0.2], gold = [0.98, 0.76, 0.14], green = [0.18, 0.6, 0.36];
    diamond.setAttribute('color', new THREE.Float32BufferAttribute([red, red, red, gold, gold, gold, gold, gold, gold, red, red, red, green, green, green, gold, gold, gold].flat(), 3));
    this.kite = quiet(new THREE.Mesh(keep(diamond), keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))));
    this.kite.scale.setScalar(KITE.size);
    group.add(this.kite);
    const string = keep(new THREE.BufferGeometry());
    string.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(7 * 3), 3));
    this.string = new THREE.Line(string, keep(new THREE.LineBasicMaterial({ color: '#f4f4f0', transparent: true, opacity: 0.55 })));
    this.string.frustumCulled = false;
    group.add(this.string);

    // The washing line, its two poles, and the pots by the steps: all one lump that never moves.
    const still = [];
    const wood = new THREE.Color('#6b5236'), clay = new THREE.Color('#b0603a');
    const ends = [LINE.from, LINE.to].map(([x, z]) => new THREE.Vector3(x, groundHeight(x, z), z));
    for (const end of ends) {
      const pole = new THREE.CylinderGeometry(0.035, 0.045, LINE.high + 0.25, 6);
      pole.translate(end.x, end.y + (LINE.high + 0.25) / 2 - 0.1, end.z);
      still.push({ geometry: pole, color: wood });
    }
    const a = ends[0].clone().setY(ends[0].y + LINE.high), b = ends[1].clone().setY(ends[1].y + LINE.high);
    const rope = new THREE.CylinderGeometry(0.008, 0.008, a.distanceTo(b), 4);
    rope.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1)));
    still.push({ geometry: rope, color: new THREE.Color('#d8d2c2') });
    const { ghat } = RIVER;
    for (const [x, z, size] of [[ghat.x0 + 0.5, ghat.front - 0.55, 1.0], [ghat.x0 + 1.05, ghat.front - 0.85, 0.78], [ghat.x1 - 0.6, ghat.front - 0.7, 0.9]]) {
      const pot = potShape(size);
      pot.translate(x, ghat.top + 0.02, z);
      still.push({ geometry: pot, color: clay });
    }
    const stillMesh = new THREE.Mesh(keep(lumped(still)), plain({ roughness: 0.85 }));
    stillMesh.userData.castShadow = false;
    group.add(stillMesh);

    const cloth = new THREE.PlaneGeometry(1, 1, 1, 3);
    cloth.translate(0, -0.5, 0);
    this.washing = quiet(new THREE.InstancedMesh(keep(cloth), keep(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1 })), WASHING.length));
    this.washing.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    WASHING.forEach(([colour], i) => this.washing.setColorAt(i, new THREE.Color(colour)));
    this.line = { a, b, turn: Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2 };
    group.add(this.washing);

    this.el.setObject3D('mesh', group);

    this.m = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.q2 = new THREE.Quaternion();
    this.v = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.e = new THREE.Euler();
    this.models = {};
  },

  /** A model the land's file stood in place, once it is there. */
  model(id) {
    const found = this.models[id] ?? document.getElementById(id);
    if (found) this.models[id] = found;
    return found?.object3D ?? null;
  },

  tick(_, delta) {
    this.clock += Math.min(delta, 100) / 1000;
    const T = this.clock;
    this.water ??= this.stage.querySelector('[riverwater]')?.components?.riverwater ?? null;
    const here = this.stage.components?.travel?.here ?? null;

    this.leaps(T);
    this.paddle(T);
    this.wade(T);
    this.hover(T, here);
    this.wander(T, here);
    this.pass(T);
    this.fly(T);
    this.dry(T);
    this.greet(T);
  },

  /**
   * A fish jumps every few seconds, ahead of the boat and to one side, and
   * leaves a ring where it came out and another where it went back in.
   */
  leaps(T) {
    const EVERY = 4.7, FIRST = 5.2, AIR = 0.82;
    const latest = Math.floor((T - FIRST) / EVERY);
    let showing = false;
    for (let n = Math.max(0, latest - 1); n <= latest; n += 1) {
      if (n < 0) continue;
      const t0 = FIRST + n * EVERY + dice(n, 1) * 1.6;
      const side = n % 2 ? 1 : -1;
      // Where the boat will be by then, and a few strokes on: always in front of the child.
      const ahead = boatAt(t0) - 5.2 - dice(n, 2) * 4.5;
      const x0 = side * (2.2 + dice(n, 3) * 3.6), z0 = Math.max(RIVER.ghat.front + 6.5, ahead);
      const heading = (dice(n, 4) - 0.5) * 2.2 + (side > 0 ? -1.2 : 1.2);
      const long = 0.95 + dice(n, 5) * 0.5, high = 0.42 + dice(n, 6) * 0.22;
      const x1 = x0 + Math.sin(heading) * long, z1 = z0 + Math.cos(heading) * long;
      const age = T - t0;
      const slot = (n % 2) * 2;
      this.water?.ring(slot, x0, z0, age, 1);
      this.water?.ring(slot + 1, x1, z1, age - AIR, 1.25);
      if (age < 0 || age > AIR) continue;
      const u = age / AIR;
      const y = RIVER.level - 0.06 + 4 * high * u * (1 - u);
      const climb = Math.atan2(4 * high * (1 - 2 * u), long);
      this.fish.position.set(x0 + (x1 - x0) * u, y, z0 + (z1 - z0) * u);
      this.fish.rotation.set(-climb, heading, 0, 'YXZ');
      this.fish.scale.setScalar(0.95 + dice(n, 7) * 0.5);
      showing = true;
    }
    this.fish.visible = showing;
  },

  /** The ducks go round their beat, one after the other, nodding as they paddle. */
  paddle(T) {
    LIFE.ducks.forEach((duck, i) => {
      const body = this.model(duck.id);
      if (!body) return;
      const [cx, cz, rx, rz] = duck.round;
      const a = (T / duck.lap + duck.lead) * TAU;
      // Not a ruled oval: it bulges and tightens as a duck's path does.
      const wob = 1 + 0.12 * Math.sin(a * 3 + i);
      const x = cx + Math.cos(a) * rx * wob, z = cz + Math.sin(a) * rz * wob;
      const dx = -Math.sin(a) * rx, dz = Math.cos(a) * rz;
      body.position.set(x, RIVER.level - 0.075 * body.scale.y + 0.006 * Math.sin(T * 2.3 + i * 2), z);
      body.rotation.set(0.05 * Math.sin(T * 2.3 + i * 2), Math.atan2(dx, dz), 0.04 * Math.sin(T * 1.7 + i), 'YXZ');
      // A soft ring off its breast every few seconds.
      const beat = 5.5, age = (T + i * 2.6) % beat;
      if (age < 0.05) duck.ringAt = [x, z];
      if (duck.ringAt) this.water?.ring(4 + i, duck.ringAt[0], duck.ringAt[1], age, 0.4);
    });
  },

  /** An egret stands, and stands, and now and then stabs at the water. */
  wade(T) {
    for (const { bird, neck, facing, lead } of this.egrets) {
      const beat = 9.5, t = (T + lead) % beat;
      // Down in a quarter of a second, held, and slowly up again.
      const stab = t < 0.25 ? ease(t / 0.25) : t < 0.7 ? 1 : 1 - ease((t - 0.7) / 1.3);
      neck.rotation.x = 1.15 * stab;
      neck.rotation.y = 0.5 * Math.sin((T + lead) * 0.23) * (1 - stab);
      bird.rotation.y = facing + 0.18 * Math.sin((T + lead) * 0.11);
    }
  },

  /** Put a wing at `at`, turned to `heading`, raised by `lift`, on the left or the right. */
  wingAt(mesh, i, at, heading, lift, side, long, wide, tilt = 0) {
    this.e.set(tilt, heading, side * lift, 'YXZ');
    this.q.setFromEuler(this.e);
    this.s.set(side * long, 1, wide);
    mesh.setMatrixAt(i, this.m.compose(at, this.q, this.s));
  },

  /**
   * Dragonflies hang over the lily pads, and every few seconds dart to
   * another spot and hang there. One keeps the boat company for the first
   * half of the crossing, and rests on its bow.
   */
  hover(T, here) {
    const spot = (d, T2) => {
      const HOLD = 3.4, n = Math.floor(T2 / HOLD), u = ease(((T2 / HOLD) % 1) / 0.14);
      const from = HAUNTS[d][Math.floor(dice(n - 1, d + 9) * 4)], to = HAUNTS[d][Math.floor(dice(n, d + 9) * 4)];
      const heading = Math.atan2(to[0] - from[0], to[2] - from[2]);
      return [from[0] + (to[0] - from[0]) * u, RIVER.level + from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u, heading];
    };
    const draw = (d, x, y, z, heading, resting) => {
      this.v.set(x, y, z);
      this.e.set(0, heading, 0);
      this.bodies.setMatrixAt(d, this.m.compose(this.v, this.q2.setFromEuler(this.e), this.s.set(1.25, 1.25, 1.25)));
      const beat = resting ? 0.12 : 0.55 * Math.sin(T * 150 + d);
      for (let w = 0; w < 4; w += 1) {
        const side = w % 2 ? 1 : -1, back = w < 2 ? 0.014 : -0.012;
        this.v.set(x + Math.sin(heading) * back, y + 0.004, z + Math.cos(heading) * back);
        this.wingAt(this.gauze, d * 4 + w, this.v, heading, beat * (w < 2 ? 1 : -0.8), side, 0.062, 0.017);
      }
    };
    for (let d = 0; d < HAUNTS.length; d += 1) {
      const [x, y, z, heading] = spot(d, T + d * 1.3);
      draw(d, x + 0.03 * Math.sin(T * 5 + d), y + 0.02 * Math.sin(T * 7.3 + d * 2), z + 0.03 * Math.cos(T * 6.1 + d), heading, false);
    }
    // The one that comes along. It joins as the boat sets off, darts about
    // ahead of the bow, rests on the bow's tip, and leaves at the sand bar.
    const d = HAUNTS.length;
    const bx = here?.x ?? 0, bz = here?.z ?? 0;
    const bow = [0, 0.64, -3.72];
    const perch = [[-0.7, 1.0, -3.0], [0.8, 0.85, -3.4], [-0.3, 1.2, -4.3], bow, bow, [0.6, 1.05, -2.8]];
    const HOLD = 2.6, n = Math.floor(T / HOLD), u = ease(((T / HOLD) % 1) / 0.16);
    const from = perch[Math.floor(dice(n - 1, 77) * perch.length)], to = perch[Math.floor(dice(n, 77) * perch.length)];
    const near = ease((T - 10) / 3) * (1 - ease((T - 31) / 3));
    if (near <= 0.001) { this.hide(this.bodies, d); for (let w = 0; w < 4; w += 1) this.hide(this.gauze, d * 4 + w); } else {
      const resting = to === bow && u >= 1;
      const jit = resting ? 0 : 1;
      // It comes in from the lily pads to the left and goes off to the right.
      const off = (1 - near) * (T < 20 ? -5 : 6);
      draw(d,
        bx + off + from[0] + (to[0] - from[0]) * u + jit * 0.03 * Math.sin(T * 5.3),
        from[1] + (to[1] - from[1]) * u + jit * 0.02 * Math.sin(T * 7.1) + (1 - near) * 0.5,
        bz + from[2] + (to[2] - from[2]) * u + jit * 0.03 * Math.cos(T * 6.3),
        Math.atan2(to[0] - from[0], to[2] - from[2]) || Math.PI, resting);
    }
    this.bodies.instanceMatrix.needsUpdate = true;
    this.gauze.instanceMatrix.needsUpdate = true;
  },

  /** Draw nothing for one of a batch. */
  hide(mesh, i) {
    mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0));
  },

  /**
   * Butterflies wander over the far bank, and one comes out to meet the boat
   * for the last part of the crossing and leads it in.
   */
  wander(T, here) {
    const draw = (b, x, y, z, heading) => {
      const beat = 0.15 + 1.05 * Math.abs(Math.sin(T * 9.5 + b * 1.7));
      this.v.set(x, y, z);
      for (const side of [-1, 1]) this.wingAt(this.flutter, b * 2 + (side > 0 ? 1 : 0), this.v, heading, beat, side, 0.075, 0.1);
    };
    ROAMS.forEach(([cx, high, cz, roam], b) => {
      const t = T * 0.32 + b * 2.1;
      const x = cx + roam * Math.sin(t) * Math.cos(t * 0.37 + b), z = cz + roam * 0.6 * Math.sin(t * 0.83 + 1 + b);
      const y = groundHeight(cx, cz) + high + 0.25 * Math.sin(t * 2.3) + 0.07 * Math.sin(T * 9.5 + b);
      const dx = Math.cos(t) * Math.cos(t * 0.37 + b), dz = Math.cos(t * 0.83 + 1 + b);
      draw(b, x, y, z, Math.atan2(dx, dz));
    });
    const b = ROAMS.length;
    const near = ease((T - 39) / 4);
    if (near <= 0.001) { this.hide(this.flutter, b * 2); this.hide(this.flutter, b * 2 + 1); } else {
      const bx = here?.x ?? 0, bz = here?.z ?? 0;
      const t = T * 0.55;
      // Out in front of the bow, coming in from the right, and drifting on ahead as the steps come near.
      const lead = 3.4 + 2.2 * ease((T - 50) / 6);
      draw(b,
        bx + (1 - near) * 7 + 0.9 * Math.sin(t) * Math.cos(t * 0.41),
        1.0 + 0.28 * Math.sin(t * 1.9) + 0.06 * Math.sin(T * 9.5),
        bz - lead + 0.7 * Math.sin(t * 0.77 + 1),
        Math.PI + 0.9 * Math.sin(t * 0.6));
    }
    this.flutter.instanceMatrix.needsUpdate = true;
  },

  /** A skein of birds goes over, high and far, from one side of the sky to the other. */
  pass(T) {
    const CROSSING = 38, n = Math.floor(T / CROSSING), u = (T / CROSSING) % 1;
    const leftward = n % 2 === 1;
    const far = -70 - dice(n, 21) * 40, high = 26 + dice(n, 22) * 12;
    const lead = (leftward ? 1 : -1) * (150 - u * 300);
    for (let i = 0; i < this.BIRDS; i += 1) {
      // A loose V behind the first bird.
      const rank = Math.ceil(i / 2), arm = i % 2 ? 1 : -1;
      const x = lead - (leftward ? -1 : 1) * rank * 2.4, z = far + arm * rank * 1.9, y = high + 0.5 * Math.sin(T * 0.7 + i);
      const beat = 0.5 * Math.sin(T * 5.2 + i * 0.9);
      this.v.set(x, y, z);
      for (const side of [-1, 1]) this.wingAt(this.birds, i * 2 + (side > 0 ? 1 : 0), this.v, leftward ? -Math.PI / 2 : Math.PI / 2, beat, side, 0.78, 0.3);
    }
    this.birds.instanceMatrix.needsUpdate = true;
  },

  /** The kite rides over the village, swinging on its string. */
  fly(T) {
    const [kx, ky, kz] = KITE.at;
    const sway = Math.sin(T * 0.33), dip = Math.sin(T * 0.51 + 1);
    const x = kx + 2.2 * sway + 0.5 * Math.sin(T * 0.9), y = ky + 0.9 * dip + 0.3 * Math.sin(T * 1.3), z = kz + 0.8 * Math.cos(T * 0.27);
    this.kite.position.set(x, y, z);
    // Leaning into the way it is going, and tipped back on the wind.
    this.kite.rotation.set(-0.5, 0, -0.45 * Math.cos(T * 0.33) - 0.15 * Math.cos(T * 0.9), 'YXZ');
    const boy = LIFE.children[0];
    const hand = [boy.x + 0.24, RIVER.ghat.top + 0.72, boy.z + 0.05];
    const line = this.string.geometry.getAttribute('position');
    for (let i = 0; i < 7; i += 1) {
      const u = i / 6;
      // The string hangs in a shallow curve, as a kite's does.
      line.setXYZ(i, hand[0] + (x - hand[0]) * u, hand[1] + (y - 0.5 * KITE.size * 0.2 - hand[1]) * u - 1.5 * Math.sin(u * Math.PI) * (1 - u * 0.5), hand[2] + (z - hand[2]) * u);
    }
    line.needsUpdate = true;
  },

  /** The washing stirs on its line. */
  dry(T) {
    const { a, b, turn } = this.line;
    WASHING.forEach(([, long], i) => {
      const u = (i + 0.6) / (WASHING.length + 0.2);
      this.v.copy(a).lerp(b, u);
      this.v.y -= 0.05 * Math.sin(u * Math.PI);
      const swing = 0.12 * Math.sin(T * 1.1 + i * 1.3) + 0.07 * Math.sin(T * 2.3 + i * 0.7);
      this.e.set(swing, turn, 0, 'YXZ');
      this.washing.setMatrixAt(i, this.m.compose(this.v, this.q.setFromEuler(this.e), this.s.set(0.66, long, 1)));
    });
    this.washing.instanceMatrix.needsUpdate = true;
  },

  /**
   * The children at the head of the steps. The boy holds the kite's string
   * and rocks on his heels; the girl hops, and hops more as the boat comes in.
   */
  greet(T) {
    const coming = ease((-boatAt(T) - 4) / 10);
    LIFE.children.forEach((child, i) => {
      const body = this.model(child.id);
      if (!body) return;
      const floor = RIVER.ghat.top + 0.02;
      if (i === 0) {
        body.position.y = floor;
        body.rotation.set(-0.06 + 0.03 * Math.sin(T * 0.9), THREE.MathUtils.degToRad(child.turn) + 0.12 * Math.sin(T * 0.33), 0.03 * Math.sin(T * 0.6), 'YXZ');
        return;
      }
      // Three hops and a rest; the rest gets shorter as the boat gets nearer.
      const round = 4.6 - 2.2 * coming, t = T % round;
      const hopping = t < 1.5 ? Math.abs(Math.sin((t / 0.5) * Math.PI)) : 0;
      body.position.y = floor + (0.07 + 0.08 * coming) * hopping;
      body.rotation.set(0, THREE.MathUtils.degToRad(child.turn) + 0.25 * Math.sin(T * 1.4), 0.07 * Math.sin(T * 3.1) * (0.4 + coming), 'YXZ');
    });
  },

  remove() {
    this.stage?.removeEventListener('lesson-step', this.onStep);
    for (const thing of this.owned) thing.dispose();
    this.el.removeObject3D('mesh');
  },
});
