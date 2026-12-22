/**
 * The life of the street in the road safety lesson: the traffic light, the
 * car, the auto and the bus that obey it, and a girl and her mother who
 * walk on the footpath, stop at the kerb, look right, left and right again,
 * and cross at the zebra crossing hand in hand.
 *
 * The street itself (the road, the footpaths, the shops, the paint: see
 * street.js and app/stages/street.json) is a place. This is what happens in
 * it. A child is not told "red means stop": they are shown a red light, and
 * a car that comes up to it and stops, on the road in front of them.
 *
 * ## Nothing here remembers anything
 *
 * Every frame each thing is asked one question: "it is second 3 of the step
 * called `red`, where are you?" The answer is a sum, never "where I was last
 * frame, a bit further on". So thirty headsets that agree on the second
 * agree on the street, the teacher's Pause holds the car where it is, and a
 * step gone back to shows what it showed before (lesson-seconds.js is the
 * only clock here).
 *
 * Nobody drives from one step into the next. Each step is one page of a
 * picture book, and is the right picture from its first moment: on the page
 * that says "red means stop" the light is red before anybody speaks.
 *
 * ## Which step is which
 *
 * `acts` is what happens on each step of the lesson, in step order. It is
 * written into the place's file by the tool that writes the lesson
 * (tools/build/roadsafety.js), so the two cannot disagree. What each act
 * is, is `SCORE` below: the colour of the light, where each vehicle is, and
 * what the two people do.
 *
 * ## What it costs
 *
 * The three vehicles are models already in the library, thinned for this
 * street (realcarlight, realautolight, realbuslight: about 3,700, 4,900 and
 * 1,900 triangles). The girl and her mother are one mesh each (5,900 and
 * 7,900 triangles). None of them throws a sun shadow, which would draw each
 * of them a second time (and the two people are most of what this street
 * draws): under each lies one soft dark patch, which is what stands a thing
 * on the ground, all five in one drawing instruction. The place's file says
 * so too (`castShadow: false` on this prop). The light is its post and board
 * (one mesh), its nine lamps (one mesh, recoloured when the light changes)
 * and the glow of the lamp that is lit. Nothing is made while it runs.
 *
 * Who the people are, and what happens if a model cannot be fetched, is as
 * in schoollife.js: they are drawn instead, and do everything the same.
 */

import { lessonSeconds, stepNumber, stepSeconds } from './lesson-seconds.js';
import { gaitOf, lookAt, stand, walk, wave } from './people-moves.js';
import { AT, between, graspAt, strike } from './people-rig.js';
import { fetchModels, person } from './schoollife.js';
import { STREET_ACTS, streetPlan } from './street-plan.js';
import { flatMaterial, mergeParts, place, rod } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 1 inside a stretch of time, 0 outside it, and `soft` seconds of rise and fall at its ends. */
const during = (t, from, to, soft = 0.45) => clamp01(Math.min((t - from) / soft, (to - t) / soft));

/**
 * The three vehicles: the model each is, and how long and how wide it is, in
 * metres. `turn` is how far round its model has to go to face the way it
 * drives: the bus comes out of its file tail first.
 */
const VEHICLES = {
  car: { model: 'realcarlight', long: 3.9, wide: 1.95, turn: 0 },
  auto: { model: 'realautolight', long: 2.7, wide: 1.4, turn: 0 },
  bus: { model: 'realbuslight', long: 9, wide: 2.14, turn: Math.PI },
};
/** Metres a second on the open road: about twenty kilometres an hour, slow for a street and easy to follow. */
const SPEED = 5.5;
/** A vehicle further than this along the road from the child is not drawn: it has gone into the haze. */
const OUT = 56;
/** Seconds between one go-by of a vehicle and its next, on the steps where traffic just flows. */
const EVERY = 20;

/** The lamps of the light: lit, and not lit. */
const LAMPS = {
  red: { on: '#ff2b1c', off: '#3d1512' },
  yellow: { on: '#ffc61a', off: '#3d300d' },
  green: { on: '#1fe062', off: '#0f3319' },
};

/* ------------------------------------------------------------ the sums -- */

/** A time wrapped round to within half of `every` each side of nought: something that comes by again and again. */
const again = (s, every = EVERY) => ((((s + every / 2) % every) + every) % every) - every / 2;

/**
 * Coming up to a stop: how many metres are still to go at second `s`, for a
 * vehicle that at second `from` is `far` metres short and going at `speed`,
 * and brakes evenly from there. Before `from` it is further back, cruising.
 */
function toGo(s, from, far, speed = SPEED) {
  const k = (s - from) / ((2 * far) / speed);
  if (k <= 0) return far + speed * (from - s);
  return k >= 1 ? 0 : far * (1 - k) * (1 - k);
}

/** Pulling away: how many metres it has gone at second `s`, having set off at second `from`. */
function gone(s, from, speed = SPEED, pull = 1.4) {
  const since = s - from;
  if (since <= 0) return 0;
  const up = speed / pull;
  return since < up ? 0.5 * pull * since * since : 0.5 * pull * up * up + speed * (since - up);
}

/* ----------------------------------------------------------- the score -- */

/**
 * Each act of the lesson.
 *
 * `light`   the lamp that is lit. `named`: the voice is talking about that
 *           lamp, so its glow beats.
 * `traffic` where each vehicle is at second `s` of the step: which lane it
 *           is in, and how far along it (metres past the middle of the
 *           crossing, the way the lane goes; less than nought is before
 *           it). `rest(name)` is where that vehicle stands when it has
 *           stopped at its line. A vehicle not named is not on the road.
 * `people`  what the girl and her mother do (the method of that name below).
 * `glow`    a part of the ground that lights up, because the voice names it.
 */
const SCORE = {
  // "Hello kids!": the street going about its day, and the two of them waving.
  hello: {
    light: 'green', people: 'greet',
    traffic: (s) => ({ auto: ['far', SPEED * again(s - 3)], car: ['near', SPEED * again(s - 8.5)] }),
  },
  // "We walk on the footpath.": nothing on the road to look at; they come along the footpath.
  footpath: { light: 'green', people: 'stroll', glow: 'footpath', traffic: () => ({}) },
  // "The road is for cars, buses and autos.": one of each goes by, the car first.
  road: {
    light: 'green', people: 'watch',
    traffic: (s) => ({ car: ['near', SPEED * again(s - 1)], bus: ['far', SPEED * again(s - 3.8)], auto: ['near', SPEED * again(s - 6.4)] }),
  },
  // "Red means stop.": the car and the auto come up to the light and stop at their lines.
  red: {
    light: 'red', named: true, people: 'mind',
    traffic: (s, rest) => ({ car: ['near', rest('car') - toGo(s, 0, 9)], auto: ['far', rest('auto') - toGo(s, 0, 12)] }),
  },
  // "Yellow means wait.": they wait.
  yellow: {
    light: 'yellow', named: true, people: 'mind',
    traffic: (s, rest) => ({ car: ['near', rest('car')], auto: ['far', rest('auto')] }),
  },
  // "Green means go.": they go, and a bus comes through after them.
  green: {
    light: 'green', named: true, people: 'mind',
    traffic: (s, rest) => ({ car: ['near', rest('car') + gone(s, 0.7)], auto: ['far', rest('auto') + gone(s, 1)], bus: ['far', SPEED * (s - 9)] }),
  },
  // "This is the zebra crossing.": the bars light up and the mother points at them; the light is red again and the road at the bars is clear.
  zebra: {
    light: 'red', people: 'point', glow: 'zebra',
    traffic: (s, rest) => ({ car: ['near', rest('car') - toGo(s, 0, 7, 5)], auto: ['far', rest('auto') - toGo(s, 0.5, 8, 5)] }),
  },
  // "We look right, then left, then right again.": what they see, each way, is something that has stopped.
  look: {
    light: 'red', people: 'look',
    traffic: (s, rest) => ({ car: ['near', rest('car')], auto: ['far', rest('auto')] }),
  },
  // "We hold a grown-up's hand and cross.": the car and the auto wait while they walk over the bars.
  cross: {
    light: 'red', people: 'cross',
    traffic: (s, rest) => ({ car: ['near', rest('car')], auto: ['far', rest('auto')] }),
  },
  // "Well done!": they are across and wave; the light goes green and the road goes on.
  done: {
    light: 'green', people: 'across',
    traffic: (s, rest) => ({ car: ['near', rest('car') + gone(s, 1)], auto: ['far', rest('auto') + gone(s, 1.4)] }),
  },
};

/* ------------------------------------------------------ what is built -- */

const box = (w, h, d, x, y, z, color, turned = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d), matrix: place(x, y, z, turned), color });

/** The traffic light without its lamps: a post, a black board with a yellow edge, and a hood over each lamp. */
function lightParts({ x, z, pole, wide, tall, deep, lamp, lamps }, ground) {
  const post = '#4a5258', board = '#1c1f24', edge = '#f2c230';
  const mid = ground + pole + tall / 2, face = z + deep / 2;
  const parts = [
    { geometry: new THREE.CylinderGeometry(0.16, 0.2, 0.4, 10), matrix: place(x, ground + 0.2, z), color: post },
    rod([x, ground + 0.4, z], [x, ground + pole + 0.1, z], 0.085, post, 8),
    box(wide, tall, deep, x, mid, z, board),
  ];
  // The yellow edge of the board, as on an Indian signal: it is how the board is found against a dark shop.
  const rim = 0.07;
  for (const s of [-1, 1]) {
    parts.push(box(rim, tall + rim, deep * 0.5, x + s * (wide / 2 + rim / 2), mid, face - deep * 0.25, edge));
    parts.push(box(wide + rim * 2, rim, deep * 0.5, x, mid + s * (tall / 2 + rim / 2), face - deep * 0.25, edge));
  }
  for (const high of Object.values(lamps)) parts.push(box(lamp * 2.3, 0.05, 0.24, x, ground + high + lamp + 0.05, face + 0.12, board, { rx: 0.18 }));
  return parts;
}

/**
 * The nine lamps: three facing the child, and three smaller ones on each
 * side of the board, facing up and down the road, which are the ones the
 * drivers see. One mesh; `which` says, for each point of it, which colour
 * of lamp it belongs to, so that the light can be changed by recolouring.
 */
function lampMesh({ x, z, wide, deep, lamp, lamps }, ground) {
  const position = [], which = [];
  Object.entries(lamps).forEach(([, high], colour) => {
    const discs = [
      [new THREE.CircleGeometry(lamp, 22), place(x, ground + high, z + deep / 2 + 0.012)],
      [new THREE.CircleGeometry(lamp * 0.5, 14), place(x + wide / 2 + 0.012, ground + high, z, { ry: Math.PI / 2 })],
      [new THREE.CircleGeometry(lamp * 0.5, 14), place(x - wide / 2 - 0.012, ground + high, z, { ry: -Math.PI / 2 })],
    ];
    for (const [disc, at] of discs) {
      const flat = disc.toNonIndexed().applyMatrix4(at);
      const points = flat.getAttribute('position');
      for (let i = 0; i < points.count; i += 1) {
        position.push(points.getX(i), points.getY(i), points.getZ(i));
        which.push(colour);
      }
      disc.dispose();
      flat.dispose();
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(position.length), 3));
  geometry.computeBoundingSphere();
  // Plain colour, not lit by the sun and not dulled by the haze: a lamp is a light.
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }));
  mesh.userData.which = which;
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  return mesh;
}

/** A soft round patch of light or of dark, drawn once: full in the middle, nothing at the rim. */
function softDisc(middle, rim) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, middle);
  fade.addColorStop(0.5, rim);
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** Something on the ground or in the air that is seen through and throws nothing: a glow, a dark patch. */
function unsolid(mesh, order) {
  mesh.userData.castShadow = false;
  mesh.userData.receiveShadow = false;
  mesh.renderOrder = order;
  return mesh;
}

/** A flat patch lying on the ground from `x0 z0` to `x1 z1`, as two triangles. */
function lying(x0, z0, x1, z1, y) {
  return [x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0];
}

/** Parts of the ground that light up yellow, the colour that has always meant "this one" (see RING in templates/scene.js). */
function glowMesh(patches) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(patches.flat()), 3));
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#ffe14d', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  mesh.visible = false;
  return unsolid(mesh, 2);
}

/**
 * A vehicle's material, made cheaper to draw without looking any different
 * from the footpath.
 *
 * A see-through part with two sides (a windscreen, and the whole of the
 * auto, whose hood is cloth) is drawn twice by default, back then front:
 * once is enough here. A car's paint comes with a coat of varnish over
 * it, which is the dearest way there is to shade a thing on a headset: it
 * is drawn as plain paint. And every part comes with pictures of how rough,
 * how metal and how dented it is, a megabyte or more each, which nobody can
 * see across a road: only the picture of its colour is kept, and the rest
 * are never sent to the graphics chip.
 */
function cheaper(material) {
  let plain = material;
  if (material.isMeshPhysicalMaterial) {
    plain = new THREE.MeshStandardMaterial();
    THREE.MeshStandardMaterial.prototype.copy.call(plain, material);
    material.dispose();
  }
  // With its picture gone a part is as rough and as metal as one number says: painted metal, or rubber.
  if (plain.roughnessMap) plain.roughness = 0.6;
  if (plain.metalnessMap) plain.metalness = 0.15;
  for (const picture of ['roughnessMap', 'metalnessMap', 'aoMap', 'normalMap']) {
    plain[picture]?.dispose();
    plain[picture] = null;
  }
  plain.forceSinglePass = true;
  return plain;
}

const spot = new THREE.Object3D();
const eye = new THREE.Vector3();

AFRAME.registerComponent('streetlife', {
  schema: {
    /** What happens on each step of the lesson, in step order (see `SCORE`). */
    acts: { type: 'string', default: STREET_ACTS.join(' ') },
  },

  init() {
    const plan = this.plan = streetPlan();
    const { walk, road, zebra, light, people } = plan;
    this.acts = this.data.acts.split(/\s+/).filter((act) => SCORE[act]);
    /** How high the road's own surface is: the strip lies a little above the ground (path.js). */
    this.roadTop = 0.02;

    const root = this.root = new THREE.Group();

    // The traffic light: what stays, the lamps, and the glow of the one that is lit.
    root.add(new THREE.Mesh(mergeParts(lightParts(light, walk.high)), flatMaterial()));
    this.lamps = lampMesh(light, walk.high);
    this.lit = null;
    this.glow = unsolid(new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: softDisc('rgba(255,255,255,0.9)', 'rgba(255,255,255,0.28)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })
    ), 4);
    root.add(this.lamps, this.glow);

    // What lights up on the ground: the bars of the crossing, and the footpath in front of the child.
    this.glows = {
      zebra: glowMesh(zebra.bars.map((z) => lying(zebra.left, z - zebra.bar / 2, zebra.right, z + zebra.bar / 2, 0.058))),
      footpath: glowMesh([lying(-9, road.from + 0.02, 9, road.from + 2.3, walk.high + 0.03)]),
    };
    root.add(this.glows.zebra, this.glows.footpath);

    // The dark patch under each vehicle and each person: all of them one drawing instruction.
    const flat = new THREE.PlaneGeometry(1, 1);
    flat.rotateX(-Math.PI / 2);
    this.patches = unsolid(new THREE.InstancedMesh(
      flat,
      new THREE.MeshBasicMaterial({ map: softDisc('rgba(0,0,0,0.62)', 'rgba(0,0,0,0.4)'), color: '#0d1014', transparent: true, depthWrite: false }),
      Object.keys(VEHICLES).length + 2
    ), 1);
    // They are all along the road: there is no one place to ask "is it in view?" of.
    this.patches.frustumCulled = false;
    this.patches.count = 0;
    root.add(this.patches);

    this.el.setObject3D('life', root);

    // The vehicles come when their models have. Until then the road is empty.
    this.vehicles = {};
    const loader = new THREE.GLTFLoader();
    const draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.();
    if (draco) loader.setDRACOLoader(draco);
    for (const [name, { model, turn }] of Object.entries(VEHICLES)) {
      loader.load(`assets/models/${model}.glb`, (gltf) => {
        if (this.left) return;
        // Turned in its own directions: first to face along the road, then nose down when it brakes.
        const holder = new THREE.Group();
        holder.rotation.order = 'YXZ';
        holder.visible = false;
        gltf.scene.traverse((object) => { if (object.isMesh) object.material = cheaper(object.material); });
        gltf.scene.rotation.y = turn;
        holder.add(gltf.scene);
        root.add(holder);
        this.vehicles[name] = holder;
        // Said again, so that whoever gives the street its shadows sees the newcomer.
        this.el.setObject3D('life', root);
      }, undefined, (error) => console.warn(`[street] No ${name} (${error?.message ?? error}); the road goes without one.`));
    }

    // The girl and her mother, in the clothes they came in; `wear` and `skin` are for when they have to be drawn.
    fetchModels(this.el.sceneEl, ['girl', 'woman']).then((models) => {
      if (this.left) return;
      this.girl = person(models, { kind: 'girl', height: people.girl, own: {}, wear: { top: '#f2c84b', bottom: '#2f9a7a' }, skin: '#b9825a' }, true);
      this.mother = person(models, { kind: 'woman', height: people.mother, own: {}, wear: { top: '#e2567c', bottom: '#6a3fa0' }, skin: '#a87048' }, true);
      this.girl.gait = gaitOf(this.girl, { bounce: 0.3 });
      this.mother.gait = gaitOf(this.mother, { bounce: 0.1 });
      this.girl.seed = 0.7;
      this.mother.seed = 2.3;
      root.add(this.girl.mesh, this.mother.mesh);
      this.el.setObject3D('life', root);
    });
  },

  remove() {
    this.left = true;
    for (const made of [this.girl, this.mother]) made?.free();
    this.root.traverse((object) => {
      if (!object.isMesh || object.isSkinnedMesh) return;
      object.geometry.dispose();
      for (const material of [].concat(object.material)) {
        if (material === flatMaterial()) continue;
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
    });
    this.el.removeObject3D('life');
  },

  /* ------------------------------------------------------- the light -- */

  /** Light one lamp and darken the other two. Only when it changes: nine discs are recoloured, and nothing is made. */
  showLight(colour) {
    if (this.lit === colour) return;
    this.lit = colour;
    const paint = this.lamps.geometry.getAttribute('color'), { which } = this.lamps.userData;
    const names = Object.keys(this.plan.light.lamps);
    const shades = names.map((name) => new THREE.Color(name === colour ? LAMPS[name].on : LAMPS[name].off));
    for (let i = 0; i < which.length; i += 1) paint.setXYZ(i, shades[which[i]].r, shades[which[i]].g, shades[which[i]].b);
    paint.needsUpdate = true;
    const { x, z, deep, lamps } = this.plan.light;
    this.glow.position.set(x, this.plan.walk.high + lamps[colour], z + deep / 2 + 0.05);
    this.glow.material.color.set(LAMPS[colour].on);
  },

  /* ---------------------------------------------------- the vehicles -- */

  /** Where a vehicle stands when it has stopped at its line: its nose a little short of the paint. */
  rest(name) {
    const { zebra } = this.plan;
    return -(zebra.stop + zebra.short + VEHICLES[name].long / 2);
  },

  /** Put every vehicle where the act has it at second `s`, with its dark patch under it. */
  drive(act, s, t) {
    const { lanes } = this.plan.road;
    const places = act.traffic(s, (name) => this.rest(name));
    this.shown = 0;
    this.nearest = null;
    for (const [name, holder] of Object.entries(this.vehicles)) {
      const [laneName, along] = places[name] ?? [null, OUT];
      holder.visible = Boolean(laneName) && Math.abs(along) < OUT;
      if (!holder.visible) continue;
      const lane = lanes[laneName];
      // How fast it is going, from where it is a moment later: for the nose to dip as it brakes and lift as it pulls away.
      const [, soon] = act.traffic(s + 0.05, (n) => this.rest(n))[name];
      const [, sooner] = act.traffic(s + 0.1, (n) => this.rest(n))[name];
      const pace = (soon - along) / 0.05, change = ((sooner - soon) - (soon - along)) / 0.0025;
      const x = lane.way * along;
      // A running engine: a still vehicle trembles a little, a moving one rides its springs.
      const ride = pace > 0.2 ? 0.006 * Math.sin(along * 1.7) : 0.0025 * Math.sin(t * 31 + x);
      holder.position.set(x, this.roadTop + ride, lane.z);
      holder.rotation.set(Math.max(-0.02, Math.min(0.02, -change * 0.012)), lane.way * Math.PI / 2, 0);

      const { long, wide } = VEHICLES[name];
      this.patch(x, this.roadTop + 0.045, lane.z, long * 1.12, wide * 1.5);

      // The one the people would be looking at: the nearest that is moving.
      const far = Math.hypot(x - this.plan.people.kerb.x, lane.z - this.plan.people.kerb.z);
      if (pace > 0.3 && far < 16 && (!this.nearest || far < this.nearest.far)) this.nearest = { x, z: lane.z, far };
    }
  },

  /** A dark patch on the ground: under a vehicle, or at somebody's feet. */
  patch(x, y, z, long, wide) {
    spot.position.set(x, y, z);
    spot.scale.set(long, 1, wide);
    spot.updateMatrix();
    this.patches.setMatrixAt(this.shown, spot.matrix);
    this.shown += 1;
  },

  /* ------------------------------------------------------ the people -- */

  /** How high the ground is `z` across the street: a footpath, the slope at the bars, the road. */
  groundAt(z) {
    const { road, walk } = this.plan;
    const on = Math.min(smooth((road.from - z) / 0.34), smooth((z - road.to) / 0.34));
    return walk.high + 0.005 + (this.roadTop - walk.high) * on;
  },

  /**
   * Stand the two of them side by side: `x z` is the middle of the pair and
   * `facing` the way both look (radians from +z, so 0 is at the child).
   * `side` is which side of her mother the girl is on, as they see it.
   */
  pair(x, z, facing, side) {
    const half = (this.plan.people.gap / 2) * side;
    const dx = Math.cos(facing) * half, dz = -Math.sin(facing) * half;
    this.girl.mesh.position.set(x + dx, this.groundAt(z + dz), z + dz);
    this.mother.mesh.position.set(x - dx, this.groundAt(z - dz), z - dz);
    this.girl.mesh.rotation.y = this.mother.mesh.rotation.y = facing;
    /** The hand each holds the other's with (+1 is the hand on a figure's own +x side). */
    this.girl.holds = -side;
    this.mother.holds = side;
  },

  /** A place on the street, as one of them sees it: across (+x) and ahead (+z) of their own nose. */
  seenBy(made, x, z) {
    const at = made.mesh.position, facing = made.mesh.rotation.y;
    const dx = x - at.x, dz = z - at.z;
    return [dx * Math.cos(facing) - dz * Math.sin(facing), dx * Math.sin(facing) + dz * Math.cos(facing)];
  },

  /** Turn somebody's head to a place on the street, `high` metres off the ground (`much` of the way). */
  glance(made, x, z, high, much = 1) {
    const [across, ahead] = this.seenBy(made, x, z);
    lookAt(made.pose, across, ahead, high - made.mesh.position.y - made.size.h * 0.93, much);
  },

  /** Hand in hand: each one's holding hand goes to the place half way between them. Then both are posed. */
  holdHands(much = 1) {
    const g = this.girl.mesh.position, m = this.mother.mesh.position;
    const x = (g.x + m.x) / 2, z = (g.z + m.z) / 2, high = this.plan.people.hands;
    for (const made of [this.girl, this.mother]) {
      const [across, ahead] = this.seenBy(made, x, z);
      if (much > 0) graspAt(made, made.pose, made.holds, across, high, ahead + 0.03, much);
      strike(made);
    }
  },

  /** Both standing at ease where they are. */
  atEase(t) {
    for (const made of [this.girl, this.mother]) stand(made, made.pose, t, made.seed);
  },

  /** Standing at the kerb, a step back from it, facing the road. */
  atKerb(t) {
    const { kerb } = this.plan.people;
    this.pair(kerb.x, kerb.z, Math.PI, 1);
    this.atEase(t);
  },

  /** Facing the child and waving with their free hands: at `where`, on one footpath or the other. */
  waving(t, where, much = 1) {
    this.pair(where.x, where.z, 0, -1);
    this.atEase(t);
    for (const made of [this.girl, this.mother]) {
      // Up for a few waves, down for a rest, and up again; the girl a moment before her mother.
      const turn = (t + made.seed * 2.2) % 7;
      wave(made, made.pose, t + made.seed, much * during(turn, 0, 5.4, 0.5), -made.holds);
      this.glance(made, this.child.x, this.child.z, this.child.y, 0.9);
    }
    this.holdHands();
  },

  /** "Hello kids!": on the child's own footpath, at the crossing. */
  greet(s, t) {
    this.waving(t, this.plan.people.kerb);
  },

  /** "Well done!": on the far footpath, across. */
  across(s, t) {
    this.waving(t, this.plan.people.over);
  },

  /**
   * "We walk on the footpath.": they come along it from the right, the
   * mother on the side of the road, and at the crossing they turn to face
   * it and stop.
   */
  stroll(s, t) {
    const { from, kerb, pace, gap } = this.plan.people;
    const far = from.x - kerb.x, turning = 1.1;
    const went = Math.min(s * pace, far), turned = smooth((s - far / pace) / turning);
    this.pair(from.x - went, kerb.z, -Math.PI / 2 - (Math.PI / 2) * turned, 1);
    for (const made of [this.girl, this.mother]) {
      const p = made.pose;
      // As they turn, each goes a quarter of the way round the middle of the pair: half a step more.
      walk(made, p, went + turned * (gap / 2) * (Math.PI / 2), made.gait, t, made.seed);
      if (turned > 0) between(p, p, stand(made, made.spare[0], t, made.seed), turned);
    }
    // The girl looks round at the child as she goes past.
    const near = Math.hypot(this.girl.mesh.position.x - this.child.x, this.girl.mesh.position.z - this.child.z);
    this.glance(this.girl, this.child.x, this.child.z, this.child.y, 0.85 * smooth((3.4 - near) / 1) * (1 - turned));
    this.holdHands();
  },

  /** "The road is for cars, buses and autos.": at the kerb, their heads following whatever goes by. */
  watch(s, t) {
    this.atKerb(t);
    if (this.nearest) {
      const much = smooth((16 - this.nearest.far) / 5);
      for (const made of [this.girl, this.mother]) this.glance(made, this.nearest.x, this.nearest.z, 1, much);
    }
    this.holdHands();
  },

  /** The three steps about the light: at the kerb, looking up at it. */
  mind(s, t) {
    const { light, walk } = this.plan;
    this.atKerb(t);
    for (const made of [this.girl, this.mother]) this.glance(made, light.x, light.z, walk.high + light.lamps.yellow, 0.9);
    this.holdHands();
  },

  /**
   * "This is the zebra crossing.": the mother shows it to the girl, her free
   * arm out over the bars (it is the arm on the side the bars are, so the
   * child behind them sees it), and both look at them.
   */
  point(s, t) {
    const { zebra } = this.plan;
    this.atKerb(t);
    for (const made of [this.girl, this.mother]) this.glance(made, 0.4, zebra.bars[1], 0, 0.8);
    // Up for a while, down for a moment, and up again.
    const mother = this.mother, h = mother.size.h, free = -mother.holds;
    graspAt(mother, mother.pose, free, free * h * 0.36, h * 0.52, h * 0.3, during(s % 6, 0.3, 5, 0.6));
    this.holdHands();
  },

  /**
   * "First we stop. We look right, then left, then right again.": both of
   * them do, with their heads and a little with their shoulders, and then
   * do it again for as long as the step is held. Their right is the
   * child's right: they stand with their backs to the child, so a child
   * who copies them looks the right way.
   */
  look(s, t) {
    this.atKerb(t);
    for (const made of [this.girl, this.mother]) {
      // The mother first, and the girl a moment after, as she has been taught.
      const round = s - 1.2 - (made === this.girl ? 0.25 : 0);
      const part = round < 0 ? -1 : round % 7.2;
      // +1 is to the right, -1 to the left.
      const way = during(part, 0, 1.9) - during(part, 2.1, 4) + during(part, 4.2, 6.1);
      const much = Math.abs(way), to = way < 0 ? -1 : 1;
      // They face away from the child, so the child's right is their own -x.
      made.pose[AT.chest + 1] += -to * 0.32 * smooth(much);
      lookAt(made.pose, -to, 0.2, 0, much);
    }
    this.holdHands();
  },

  /**
   * "We hold a grown-up's hand and cross.": a moment at the kerb, then over
   * the bars at a walk, looking right while they are in the near lane and
   * left in the far one. Across, they turn round, and wave.
   */
  cross(s, t) {
    const { kerb, over, pace } = this.plan.people, { road } = this.plan;
    const far = kerb.z - over.z, sets = 0.8, turning = 1.2;
    const went = clamp01((s - sets) / (far / pace)) * far;
    const there = s - sets - far / pace, turned = smooth(there / turning);
    if (turned >= 1) {
      this.waving(t, over, smooth((there - turning) / 0.6));
      return;
    }
    const z = kerb.z - went;
    this.pair(kerb.x, z, Math.PI, 1);
    // Turning round where they stand, each on their own spot.
    this.girl.mesh.rotation.y = this.mother.mesh.rotation.y = Math.PI * (1 + turned);
    const moving = smooth((s - sets) / 0.5) * (1 - smooth((there + 0.4) / 0.4));
    for (const made of [this.girl, this.mother]) {
      const p = made.pose;
      walk(made, p, went, made.gait, t, made.seed);
      if (moving < 1) between(p, stand(made, made.spare[0], t, made.seed), p, moving);
      // In each lane, a look the way its traffic comes from.
      const right = during(z, road.middle + 0.2, road.from - 0.1, 0.5), left = during(z, road.to + 0.4, road.middle - 0.2, 0.5);
      lookAt(p, left - right, 0.6, 0, 0.75 * Math.max(left, right));
    }
    this.holdHands(1 - smooth(there / 0.3));
  },

  /* ----------------------------------------------------------- frame -- */

  tick() {
    const t = lessonSeconds(), s = stepSeconds();
    const act = SCORE[this.acts[Math.max(0, Math.min(this.acts.length - 1, stepNumber() - 1))]] ?? SCORE.hello;

    this.showLight(act.light);
    // The lamp that is lit glows; the one the voice is talking about beats, slowly, like a heart.
    const beat = 0.5 + 0.5 * Math.sin(t * TAU * 0.8);
    const size = this.plan.light.lamp * (act.named ? 4.6 + 2 * beat : 3.8);
    this.glow.scale.set(size, size, 1);
    this.glow.material.opacity = act.named ? 0.55 + 0.4 * beat : 0.5;

    for (const [name, mesh] of Object.entries(this.glows)) {
      mesh.visible = act.glow === name;
      mesh.material.opacity = name === 'zebra' ? 0.2 + 0.5 * beat : 0.1 + 0.2 * beat;
    }

    this.drive(act, s, t);

    if (this.girl) {
      // Where the child wearing the headset is, on the land.
      this.el.sceneEl.camera.getWorldPosition(eye);
      this.child = this.el.object3D.worldToLocal(eye);
      this[act.people](s, t);
      for (const made of [this.girl, this.mother]) {
        const at = made.mesh.position, wide = made.size.h * 0.52;
        this.patch(at.x, at.y + 0.03, at.z, wide, wide);
      }
    }
    this.patches.count = this.shown;
    this.patches.instanceMatrix.needsUpdate = true;
  },
});
