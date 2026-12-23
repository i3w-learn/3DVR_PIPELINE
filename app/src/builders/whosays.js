/**
 * "Who says what": a guessing game of sounds, played on one plain page.
 *
 *   whosays   the page's three round stands, the horn the sounds come out of,
 *             the coloured waves of a sound, and the game itself
 *
 * The lesson was eight birds and animals in a garden, far off and small among
 * a tree, a fence, a pond and a bird table, and the crow and the owl could
 * hardly be found. Now there is a warm page with nothing on it but three
 * stands, and the game is one a child of four can follow with no words:
 *
 *   hello     three animals stand on the stands, in their own colours. When
 *             the voice has said hello each calls in turn: it comes forward,
 *             its sound plays, waves of colour go out from its mouth, and the
 *             sound is written over it (CAW CAW, काँव काँव);
 *   a question  three animals wait on the stands as soft grey-blue shapes.
 *             The voice asks, and then the answer's own sound comes out of a
 *             horn at the top of the page, with the sound written beside it.
 *             The child looks at a shape (or the teacher touches it). A wrong
 *             one wobbles and stays grey. The right one fills with colour,
 *             rides its stand to the front, grows to half the picture, and
 *             calls again with its name over it and its sound beside its
 *             mouth; the others go, stands and all. A child who does not
 *             choose is shown the answer all the same, before the step ends.
 *
 * Nothing points with a ring, an arrow or a cross: a thing is shown by its
 * colour, by growing and by coming forward.
 *
 * ## Who is in charge of what
 *
 * The animals and the words are the lesson's own objects, so the checks see
 * every model and every letter (tools/build/sounds.js writes them). This
 * moves them: where each is, how big, whether it is a grey shape or itself,
 * which piece of its own animation it is playing. What happens when is in the
 * plan the tool writes (`plan`); nothing about one animal is written here.
 *
 * A choice is told the way the lesson always told it: `explore-chose` on the
 * animal, which the shell (lesson-sync.js) answers with the animal's sound
 * and then its own sentence. The sound that comes out of the horn, and each
 * call of the first step, is `performer-calls`: the sound alone.
 *
 * ## Looking is choosing
 *
 * In a headset a child chooses by resting their eyes on a thing. Their eyes
 * rest on something from the first moment, so a choice made while the voice
 * is still asking is held, and counts when the sound has been heard, if
 * they are still looking at it then. The answer never stands in the middle,
 * where eyes rest by themselves.
 *
 * ## Words touch nothing
 *
 * A name is written just over its animal and a sound beside its mouth. How
 * high and how wide an animal LOOKS from where the child stands is measured
 * from its own skin as it is posed (`seen`), once, when it takes its place:
 * a crow leans its head a long way toward the child, and a box round it
 * would say it was shorter than it looks.
 *
 * ## Time
 *
 * Everything that is not a child's choice is a sum of the step and how many
 * seconds into it the class is (lesson-seconds.js): every headset shows the
 * same moment, and the teacher's Pause holds it. A choice is the child's own
 * and happens on their headset alone, as it always did in this lesson.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';

const DEG = Math.PI / 180;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 to 1, going a little past and settling: a thing popping up. */
const pop = (k) => { const c = clamp01(k) - 1; return 1 + 2.70158 * c * c * c + 1.70158 * c * c; };
/** 1 inside a stretch of time and 0 outside it, rising over `rise` seconds and falling over `fall`. */
const during = (t, from, to, rise = 0.25, fall = rise) => clamp01(Math.min((t - from) / rise, (to - t) / fall));
/** One hop: up and down again over `long` seconds from `from`. */
const hop = (t, from, long) => { const k = (t - from) / long; return k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI); };

/** A soft round light, bright in the middle and gone at the edge. */
let glowMap = null;
function glowPicture() {
  if (glowMap) return glowMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d');
  const soft = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 24; i += 1) soft.addColorStop(i / 24, `rgba(255,255,255,${(((1 + Math.cos((Math.PI * i) / 24)) / 2) ** 1.5).toFixed(4)})`);
  c.fillStyle = soft; c.fillRect(0, 0, 256, 256);
  glowMap = new THREE.CanvasTexture(canvas);
  glowMap.colorSpace = THREE.SRGBColorSpace;
  return glowMap;
}

/* ------------------------------------------------------------ the set -- */

const solid = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0, ...more });

/** A mesh that throws a shadow and takes one, or not. */
function part(geometry, material, { casts = true, takes = true } = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = casts; mesh.receiveShadow = takes;
  mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes;
  return mesh;
}

/**
 * A round stand, like the tub an animal sits on in a circus ring: a wide
 * drum of one soft colour with a pale top, a rim round the top and a band
 * round the foot. Its foot is at nought.
 */
function stand({ top, radius }, colour) {
  const group = new THREE.Group();
  const body = new THREE.Color(colour);
  const deep = body.clone().multiplyScalar(0.8);
  const side = new THREE.CylinderGeometry(radius * 0.94, radius, top, 56, 1, true);
  side.translate(0, top / 2, 0);
  group.add(part(side, solid(body)));
  const lid = new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, 0.02, 56);
  lid.translate(0, top - 0.01, 0);
  group.add(part(lid, solid('#fff9ec', { roughness: 0.8 })));
  const rim = new THREE.TorusGeometry(radius * 0.94, 0.022, 10, 56);
  rim.rotateX(Math.PI / 2); rim.translate(0, top - 0.012, 0);
  group.add(part(rim, solid(deep)));
  const band = new THREE.CylinderGeometry(radius * 1.004, radius * 1.012, 0.07, 56, 1, true);
  band.translate(0, 0.09, 0);
  group.add(part(band, solid(deep), { casts: false }));
  return group;
}

/**
 * The horn the sounds come out of: the bell of a loudspeaker, the kind that
 * hangs over every school yard and fair, coral outside and yellow inside,
 * with a round box at its back. Its mouth faces along +z and the middle of its
 * bell is at nought.
 */
const HORN = { long: 0.62, throat: 0.055, mouth: 0.31, back: -0.3 };

function horn(colours) {
  const group = new THREE.Group();
  const { long, throat, mouth, back } = HORN;
  const points = [];
  for (let i = 0; i <= 30; i += 1) { const s = i / 30; points.push(new THREE.Vector2(throat + (mouth - throat) * s ** 2.1, long * s)); }
  const bell = new THREE.LatheGeometry(points, 64);
  bell.rotateX(Math.PI / 2); bell.translate(0, 0, back);
  group.add(part(bell, solid(colours.out, { side: THREE.FrontSide, roughness: 0.45 }), { takes: false }));
  group.add(part(bell, solid(colours.in, { side: THREE.BackSide, roughness: 0.75 }), { casts: false, takes: false }));
  const lip = new THREE.TorusGeometry(mouth, 0.024, 12, 64);
  lip.translate(0, 0, back + long);
  group.add(part(lip, solid(colours.lip, { roughness: 0.5 }), { takes: false }));
  // A band round the bell where it begins to open, and the round box the sound is made in.
  const at = 0.42, wide = throat + (mouth - throat) * at ** 2.1;
  const band = new THREE.TorusGeometry(wide + 0.004, 0.016, 10, 48);
  band.translate(0, 0, back + long * at);
  group.add(part(band, solid(colours.lip, { roughness: 0.5 }), { takes: false }));
  const box = new THREE.CylinderGeometry(0.115, 0.115, 0.2, 32);
  box.rotateX(Math.PI / 2); box.translate(0, 0, back - 0.07);
  group.add(part(box, solid(colours.box), { takes: false }));
  const cap = new THREE.SphereGeometry(0.115, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.rotateX(-Math.PI / 2); cap.scale(1, 1, 0.5); cap.translate(0, 0, back - 0.17);
  group.add(part(cap, solid(colours.box), { takes: false }));
  const ring = new THREE.TorusGeometry(0.115, 0.014, 8, 32);
  ring.translate(0, 0, back + 0.03);
  group.add(part(ring, solid(colours.lip), { takes: false }));
  return group;
}

/**
 * The waves of a sound: curved strokes of colour that leave a mouth one
 * after another, grow as they go and fade. Drawn flat, facing the child.
 * They go out along +x of their group; turn the group to send them elsewhere.
 */
function waves(colours, count = 4) {
  const group = new THREE.Group();
  const arcs = [];
  const open = 104 * DEG;
  for (let i = 0; i < count; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.87, 1, 40, 1, -open / 2, open),
      new THREE.MeshBasicMaterial({ color: colours[i % colours.length], transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    );
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
    mesh.renderOrder = 4;
    mesh.visible = false;
    group.add(mesh);
    arcs.push(mesh);
  }
  /** `loud` 0 to 1; `t` seconds; they travel from `near` metres out to `far`. */
  group.userData.play = (loud, t, near, far, speed = 1.25) => {
    arcs.forEach((mesh, i) => {
      const k = (((t * speed + i / arcs.length) % 1) + 1) % 1;
      const seen = loud * Math.min(1, k / 0.12) * (1 - k) ** 0.8;
      mesh.visible = seen > 0.02;
      mesh.material.opacity = Math.min(1, seen * 1.25);
      mesh.scale.setScalar(lerp(near, far, k));
    });
  };
  return group;
}

/* ----------------------------------------------------------- an animal -- */

/**
 * A copy of a material that can be drawn as itself or as a plain shape of
 * one colour, and anything between: the shape keeps its own form and shading,
 * and where its picture is cut out (a feather's edge) it stays cut out.
 */
function twoFaced(material, look) {
  const mine = material.clone();
  mine.onBeforeCompile = (shader) => {
    shader.uniforms.uShape = look.shape;
    shader.uniforms.uGrey = look.grey;
    shader.fragmentShader = `uniform vec3 uShape;\nuniform float uGrey;\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, uShape, uGrey);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= 1.0 - uGrey;');
  };
  mine.customProgramCacheKey = () => 'whosays-two-faced';
  return mine;
}

/**
 * The box an animal fills as its bones hold it now, in the measure of
 * `space`: every corner of its skin is asked, because the tips of a cat's
 * ears are few and a name is hung just over them.
 */
function posedBox(model, space) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const v = new THREE.Vector3();
  // Not updateWorldMatrix alone: a skinned mesh works out where its skin is from where it was LAST told it stood.
  model.updateWorldMatrix(true, false);
  model.updateMatrixWorld(true);
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    if (mesh.isSkinnedMesh) mesh.skeleton.update();
    const corners = mesh.geometry?.getAttribute('position');
    if (!corners) return;
    for (let i = 0; i < corners.count; i += 1) {
      if (mesh.isSkinnedMesh) mesh.getVertexPosition(i, v); else v.fromBufferAttribute(corners, i);
      mesh.localToWorld(v); space.worldToLocal(v);
      for (let k = 0; k < 3; k += 1) { const c = v.getComponent(k); if (c < min[k]) min[k] = c; if (c > max[k]) max[k] = c; }
    }
  });
  return Number.isFinite(min[0]) ? { min, max } : null;
}

const turnOf = (by, share = 1) => new THREE.Quaternion().setFromEuler(new THREE.Euler(by[0] * share * DEG, by[1] * share * DEG, by[2] * share * DEG, 'YXZ'));
const depthOf = (o) => { let n = 0; for (let p = o.parent; p; p = p.parent) n += 1; return n; };

/* ---------------------------------------------------------------- game -- */

AFRAME.registerComponent('whosays', {
  schema: {
    /** The whole game, as text (tools/build/sounds.js writes it). */
    plan: { type: 'string', default: '{}' },
  },

  init() {
    const plan = (this.plan = JSON.parse(this.data.plan));
    this.lang = document.body.dataset.lang ?? 'en';
    this.group = new THREE.Group();

    // A soft light on the wall behind the stands, so the page is not flat.
    if (plan.glow) {
      const [x, y, z, size, strength] = plan.glow;
      const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), color: '#fffdf4', transparent: true, opacity: strength, depthWrite: false, fog: false, toneMapped: false }));
      light.position.set(x, y, z); light.scale.set(size * 1.7, size, 1);
      light.userData.castShadow = false;
      light.renderOrder = -2;
      this.group.add(light);
    }

    this.stands = plan.seats.map((seat, i) => {
      const one = stand(plan.stand, plan.stand.colours[i % plan.stand.colours.length]);
      one.position.set(seat.x, 0, seat.z);
      this.group.add(one);
      return one;
    });

    this.horn = new THREE.Group();
    this.hornBody = horn(plan.horn.colours);
    this.hornBody.rotation.set(plan.horn.pitch * DEG, plan.horn.yaw * DEG, 0, 'YXZ');
    this.horn.add(this.hornBody);
    this.horn.position.set(...plan.horn.at);
    // Where the middle of its mouth is: the waves of a sound begin there.
    this.hornMouth = new THREE.Vector3(0, 0, (HORN.back + HORN.long) * plan.horn.size).applyEuler(this.hornBody.rotation).add(this.horn.position);
    this.group.add(this.horn);
    this.hornWaves = waves(plan.waves, 4);
    this.group.add(this.hornWaves);
    this.mouthWaves = waves(plan.waves, 4);
    this.group.add(this.mouthWaves);

    this.el.setObject3D('whosays', this.group);

    /** Each animal of the lesson, by its name there, once it has been found. */
    this.actors = new Map();
    /** Each word of the lesson, the same. */
    this.words = new Map();
    this.run = null;
    this.matrix = new THREE.Matrix4();
    this.quat = new THREE.Quaternion();
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this.vector = new THREE.Vector3();
    this.hung = new THREE.Quaternion();
  },

  /* ---------------------------------------------- finding the lesson -- */

  stage() {
    return this.el.parentNode;
  },

  actor(id) {
    let actor = this.actors.get(id);
    if (!actor) {
      const el = this.stage()?.querySelector(`#${CSS.escape(id)}`);
      if (!el) return null;
      actor = { id, el, spec: this.plan.cast[id], model: null, hover: false, wrongAt: -99 };
      this.actors.set(id, actor);
      // The box a look or a touch lands on (behaviours/tap-target.js), and what a look does.
      el.setAttribute('tap-target', '');
      el.addEventListener('click', () => this.choose(actor));
      el.addEventListener('mouseenter', () => { actor.hover = true; });
      el.addEventListener('mouseleave', () => { actor.hover = false; if (this.run?.early === actor) this.run.early = null; });
      el.addEventListener('model-loaded', () => this.bind(actor));
    }
    if (!actor.model) this.bind(actor);
    return actor;
  },

  /** Make an animal ready once its model is here: its two faces, its moves, its bent bones, and how big it is as it stands. */
  bind(actor) {
    const model = actor.el.getObject3D('mesh');
    if (!model || actor.model === model) return;
    const { spec } = actor;
    actor.model = model;
    actor.look = { shape: { value: new THREE.Color(this.plan.shape) }, grey: { value: 1 } };
    model.traverse((o) => {
      // Bones carry a wing far outside the box the model was measured in.
      if (o.isSkinnedMesh) o.frustumCulled = false;
      if (!o.isMesh) return;
      const dress = (m) => {
        const mine = twoFaced(m, actor.look);
        const tint = Array.isArray(spec.tint) ? spec.tint : spec.tint?.[m.name];
        if (tint) mine.color?.multiply(new THREE.Color().setRGB(...tint, THREE.LinearSRGBColorSpace));
        return mine;
      };
      o.material = Array.isArray(o.material) ? o.material.map(dress) : dress(o.material);
    });

    actor.moves = {};
    const moves = Object.entries(spec.moves ?? {});
    if (moves.length) actor.mixer = new THREE.AnimationMixer(model);
    for (const [name, move] of moves) {
      const clip = (model.animations ?? []).find((c) => c.name === move.clip);
      if (!clip) { console.warn(`[whosays] ${actor.id}: the model has no movement called "${move.clip}"`); continue; }
      const action = actor.mixer.clipAction(clip.clone());
      action.play();
      action.setEffectiveWeight(0);
      actor.moves[name] = { action, from: move.from ?? 0, to: move.to ?? clip.duration, speed: move.speed ?? 1, once: Boolean(move.once), back: Boolean(move.back) };
    }

    actor.bends = Object.entries(spec.bend ?? {}).flatMap(([name, by]) => {
      const bone = model.getObjectByName(name);
      if (!bone) { console.warn(`[whosays] ${actor.id}: the model has no bone called "${name}"`); return []; }
      return [{ bone, by, calls: false, deep: depthOf(bone), clip: bone.quaternion.clone(), left: new THREE.Quaternion(NaN, 0, 0, 1) }];
    });
    for (const [name, by] of Object.entries(spec.opens ?? {})) {
      const bone = model.getObjectByName(name);
      if (!bone) { console.warn(`[whosays] ${actor.id}: the model has no bone called "${name}"`); continue; }
      actor.bends.push({ bone, by, calls: true, deep: depthOf(bone), clip: bone.quaternion.clone(), left: new THREE.Quaternion(NaN, 0, 0, 1) });
    }
    actor.bends.sort((a, b) => a.deep - b.deep);

    // How big it is as it stands, in its own measure: its bones are put where
    // its resting move puts them first, or it is measured as it was modelled.
    const o = actor.el.object3D;
    o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1);
    this.pose(actor, 0, 0, 0, 0);
    const box = posedBox(model, o) ?? { min: [-0.2, 0, -0.2], max: [0.2, 0.4, 0.2] };
    const wide = box.max[0] - box.min[0], tall = box.max[1] - box.min[1], deep = box.max[2] - box.min[2];
    const turn = this.plan.yaw * DEG;
    const seen = wide * Math.abs(Math.cos(turn)) + deep * Math.abs(Math.sin(turn));
    actor.size = Math.min(spec.tall / tall, (spec.wide ?? this.plan.wide) / seen);
    actor.foot = [(box.min[0] + box.max[0]) / 2 + (spec.shift?.[0] ?? 0) * wide, box.min[1], (box.min[2] + box.max[2]) / 2 + (spec.shift?.[1] ?? 0) * deep];
    actor.tall = tall * actor.size;
    actor.across = seen * actor.size;
    // Measured afresh by whatever keeps a box round it.
    actor.el.emit('settled', null, false);
  },

  word(id) {
    let el = this.words.get(id);
    if (!el) {
      el = this.stage()?.querySelector(`#${CSS.escape(id)}`);
      if (el) this.words.set(id, el);
    }
    return el ?? null;
  },

  /* ----------------------------------------------------------- a body -- */

  /** Put one move's action at the moment it would be at, having begun `since` seconds ago. */
  move(actor, name, since, weight) {
    const move = actor.moves[name];
    if (!move) return;
    const long = move.to - move.from;
    const gone = Math.max(0, since) * move.speed;
    const at = long <= 0 ? 0 : move.once ? Math.min(gone, long) : move.back ? long - Math.abs((gone % (long * 2)) - long) : gone % long;
    move.action.time = move.from + at;
    move.action.enabled = weight > 0;
    move.action.setEffectiveWeight(weight);
  },

  /**
   * What an animal's own body is doing: resting (second `t` of the step), or
   * `calling` (0 to 1) `since` seconds into its call, its mouth `open` so far.
   */
  pose(actor, t, calling, since, open) {
    if (actor.mixer) {
      const calls = actor.moves.call ? calling : 0;
      this.move(actor, 'rest', t, 1 - calls);
      this.move(actor, 'call', since, calls);
      actor.mixer.update(0);
    }
    // Each bent bone is turned on from where its move has put it, the bones nearest the body first.
    // A move only writes to a bone when its pose changes, so a bone found as it was left is not turned twice.
    for (const b of actor.bends ?? []) {
      if (!b.bone.quaternion.equals(b.left)) b.clip.copy(b.bone.quaternion);
      const hung = this.hung.identity();
      for (let p = b.bone.parent; p && p !== actor.el.object3D; p = p.parent) hung.premultiply(p.quaternion);
      const turn = turnOf(b.by, b.calls ? open : 1);
      b.bone.quaternion.copy(hung).invert().multiply(turn).multiply(hung).multiply(b.clip);
      b.left.copy(b.bone.quaternion);
    }
  },

  /**
   * Stand an animal with the middle of its feet at `x y z`, turned `yaw`
   * degrees (or the one way it is always seen: an owl whose face is over
   * its shoulder), `grown` times its size, leaning `roll` degrees, drawn `tall`
   * times as tall as it is (and as much wider as it is shorter).
   */
  stand(actor, x, y, z, yaw, grown, roll = 0, tall = 1) {
    const o = actor.el.object3D;
    const size = actor.size * grown, wide = size / Math.sqrt(tall);
    // Drawn the other way round, if its model looks the wrong way: a crow whose head is turned to its right.
    const flip = actor.spec.mirror ? -1 : 1;
    o.scale.set(wide * flip, size * tall, wide);
    // One that is always seen from the same side is turned by where it stands, too: from the left of the page the child sees more of its right.
    const [ex, , ez] = this.plan.eye;
    const faces = actor.spec.yaw === undefined ? yaw : actor.spec.yaw - Math.atan2(x - ex, ez - z) / DEG;
    o.quaternion.setFromEuler(this.euler.set(0, faces * DEG, roll * DEG, 'YXZ'));
    this.vector.set(actor.foot[0] * wide * flip, actor.foot[1] * size * tall, actor.foot[2] * wide).applyQuaternion(o.quaternion);
    o.position.set(x - this.vector.x, y - this.vector.y, z - this.vector.z);
  },

  /**
   * How much of the child's view an animal fills as it stands now: its left
   * and right, top and bottom, each as a slope from the eyes (metres across
   * or up for each metre away). A crow leans its head a long way toward the
   * child, so how tall it LOOKS is not how tall it is; words are kept clear
   * of what is seen. Every corner of its skin is asked: done when an animal
   * takes its place, never each frame.
   */
  seen(actor) {
    const [ex, ey, ez] = this.plan.eye;
    const stage = this.el.object3D.parent, v = this.vector;
    const box = { left: Infinity, right: -Infinity, top: -Infinity, bottom: Infinity };
    actor.el.object3D.updateWorldMatrix(true, false);
    actor.el.object3D.updateMatrixWorld(true);
    actor.model.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (mesh.isSkinnedMesh) mesh.skeleton.update();
      const corners = mesh.geometry?.getAttribute('position');
      if (!corners) return;
      for (let i = 0; i < corners.count; i += 1) {
        if (mesh.isSkinnedMesh) mesh.getVertexPosition(i, v); else v.fromBufferAttribute(corners, i);
        mesh.localToWorld(v); stage.worldToLocal(v);
        const away = ez - v.z;
        if (away < 0.05) continue;
        const across = (v.x - ex) / away, up = (v.y - ey) / away;
        if (across < box.left) box.left = across;
        if (across > box.right) box.right = across;
        if (up > box.top) box.top = up;
        if (up < box.bottom) box.bottom = up;
      }
    });
    return box;
  },

  /**
   * Where the answer stands once it is out, and where its words go: it grows
   * until it fills half the picture (its top as high as the plan allows, or
   * as wide as it allows), its name is written just over it and its sound to
   * the right of the waves from its mouth, and the three together sit in the
   * middle of the page. Measured as it calls, its head at its highest.
   */
  fit(actor) {
    const { plan } = this, r = plan.reveal, top = plan.stand.top;
    const [ex, ey, ez] = plan.eye;
    const z = r.seat[1], far = ez - z, floor = (top - ey) / far;
    const [sayWide, sayTall] = (plan.sizes?.[actor.id]?.say ?? [0.8, 0.4]).map((k) => k * r.sayGrown);
    const [across, up] = actor.spec.mouth ?? [0.3, 0.85];
    const turned = (x) => (actor.spec.shows ?? r.yaw) - Math.atan2(x - ex, far) / DEG;
    let full = 1, x = r.seat[0], box = null, say = 0;
    this.pose(actor, 0, 0, 0, 1);
    for (let k = 0; k < 5; k += 1) {
      this.stand(actor, x, top, z, turned(x), full, 0, 1.05);
      box = this.seen(actor);
      // Its sound begins where the waves from its mouth end, and never nearer than a little way from its side.
      const mouth = x + across * actor.tall * full;
      say = Math.max(mouth + r.waves * full + r.sayGap, ex + (box.right + r.gap) * (ez - r.sayZ));
      if (k === 4) break;
      full = Math.min(r.grown, full * Math.min((r.top - floor) / (box.top - floor), r.wide / (box.right - box.left)));
      // The animal and its sound together, in the middle of the page.
      x -= ((box.left + (say + sayWide - ex) / (ez - r.sayZ)) / 2) * far * 0.9;
    }
    const mouthUp = (top + up * actor.tall * full - ey) / (far - 0.25);
    const nameFar = ez - r.nameZ;
    return {
      full, x, yaw: turned(x),
      name: [ex + ((box.left + box.right) / 2) * nameFar, ey + (box.top + r.gap) * nameFar, r.nameZ],
      say: [say + sayWide / 2, ey + mouthUp * (ez - r.sayZ) - sayTall * 0.5, r.sayZ],
    };
  },

  /* ---------------------------------------------------------- choices -- */

  /** A look has rested on an animal, or a finger has touched it. */
  choose(actor) {
    const { run } = this;
    if (!run || !run.who.includes(actor.id)) return;
    const t = stepSeconds();
    if (t < run.gate) { run.early = actor; return; }
    if (run.step.kind === 'hello') { this.say(actor, t); return; }
    if (run.picked) {
      // The one that has shown itself says it again, once it has finished.
      if (actor.id === run.step.answer && t > run.said.t0 + run.said.long) this.say(actor, t);
      return;
    }
    if (actor.id !== run.step.answer) { actor.wrongAt = t; return; }
    run.picked = { t0: t };
    this.say(actor, t);
  },

  /** An animal answers: its sound, then its own sentence (lesson-sync.js plays both). */
  say(actor, t) {
    const { plan } = this;
    const line = actor.spec.line ? (actor.spec.line[this.lang] ?? Math.max(...Object.values(actor.spec.line))) : 0;
    this.run.said = { id: actor.id, t0: t, sound: actor.spec.sound ?? 1.5, long: plan.pace.lead + line + 0.4 };
    actor.el.emit('explore-chose', { id: actor.id, walking: false, script: JSON.parse(actor.el.dataset.script || '{}') }, true);
  },

  /** Something that happens once, at its own second. Somebody who joins the step late has missed it. */
  once(name, at, t, what) {
    const { run } = this;
    if (run.done[name] || t < at) return;
    run.done[name] = true;
    if (t - at < 0.4) what();
  },

  /** A step begins: nothing has been chosen, and the seconds of its own happenings are worked out. */
  begin(n) {
    const { plan } = this;
    const step = plan.steps[n - 1] ?? null;
    for (const actor of this.actors.values()) { actor.wrongAt = -99; }
    if (!step) { this.run = null; return; }
    const voice = step.voice[this.lang] ?? Math.max(...Object.values(step.voice));
    const run = (this.run = { n, step, who: step.who, picked: null, said: null, early: null, done: {}, over: {}, fit: null });
    if (step.kind === 'hello') {
      let at = voice + plan.pace.clue;
      run.calls = step.who.map((id) => {
        const call = { id, t0: at, sound: plan.cast[id].sound };
        at += call.sound + plan.pace.between;
        return call;
      });
      // Each has called before a look is answered: the last of them has been heard for a while by then.
      const last = run.calls[run.calls.length - 1];
      run.gate = last ? last.t0 + Math.min(last.sound, plan.pace.helloGate) : voice;
    } else {
      const sound = plan.cast[step.answer].sound;
      run.clue = voice + plan.pace.clue;
      run.gate = run.clue + Math.min(sound, plan.pace.gate);
      run.shown = run.clue + Math.max(sound + plan.pace.afterSound, plan.pace.think);
      run.sound = sound;
    }
  },

  /* -------------------------------------------------------- each frame -- */

  tick() {
    const { plan } = this;
    const n = stepNumber(), t = stepSeconds();
    if (!this.run || this.run.n !== n || t < this.last - 0.5) this.begin(n);
    this.last = t;
    const { run } = this;

    // Everybody who is not in this step is out of sight.
    const here = new Set(run?.who ?? []);
    for (const id of Object.keys(plan.cast)) {
      if (here.has(id)) continue;
      const actor = this.actor(id);
      if (actor) actor.el.object3D.visible = false;
    }
    const wordsHere = new Set();

    this.horn.visible = false;
    this.hornWaves.userData.play(0, t, 0, 0);
    this.mouthWaves.userData.play(0, t, 0, 0);
    this.stands.forEach((one, i) => { one.position.set(plan.seats[i].x, 0, plan.seats[i].z); one.scale.setScalar(1); one.visible = true; });
    if (!run) { this.hideWords(wordsHere); return; }

    // A choice made too soon counts when its time comes, if they are still looking.
    if (run.early && t >= run.gate) { const actor = run.early; run.early = null; if (actor.hover) this.choose(actor); }

    if (run.step.kind === 'hello') this.hello(run, t, wordsHere);
    else this.ask(run, t, wordsHere);
    this.hideWords(wordsHere);
  },

  /** The words of every other step, and those whose moment has not come, are not there. */
  hideWords(shown) {
    for (const groups of Object.values(this.plan.words)) {
      for (const group of Object.values(groups)) {
        for (const one of group) {
          if (shown.has(one.id)) continue;
          const el = this.word(one.id);
          if (el) el.object3D.visible = false;
        }
      }
    }
  },

  /** Put a set of words at `at`, `size` times as big as they are written (0: not there). */
  write(group, at, size, shown) {
    for (const one of group) {
      const el = this.word(one.id);
      if (!el) continue;
      shown.add(one.id);
      if (!el.lit) this.light(el);
      el.object3D.visible = size > 0.02;
      el.object3D.position.set(at[0] + one.dx * size, at[1] + one.dy * size, at[2]);
      el.object3D.scale.setScalar(Math.max(size, 0.001));
    }
  },

  /**
   * A Hindi card faces the child and not the sun, so its paper is drawn
   * grey: it is given a little light of its own, and is the colour it was
   * asked to be.
   */
  light(el) {
    el.object3D.traverse((o) => {
      if (!o.isMesh || o.geometry?.type !== 'BoxGeometry' || !o.material?.emissive) return;
      o.material.emissive.copy(o.material.color);
      o.material.emissiveIntensity = 0.5;
      el.lit = true;
    });
  },

  /** How loud a sound is `since` seconds into it: up at each of its beats, down between, nothing once it is over. */
  loud(spec, since) {
    if (since < 0 || since > spec.sound) return 0;
    let most = 0;
    for (const beat of spec.beats ?? [0]) {
      const k = since - beat;
      if (k >= 0) most = Math.max(most, Math.exp(-k * (spec.fades ?? 3.2)));
    }
    return most * during(since, 0, spec.sound, 0.08, 0.3);
  },

  /**
   * Waves going out from an animal's mouth, to its right (`side` 1) or its
   * left (-1). Its mouth is so far across and so far up it, as shares of
   * its height; one that is always seen from the same side has its mouth
   * somewhere else when the sound leaves on the left, the third number.
   */
  fromMouth(actor, x, y, z, grown, side, loud, t) {
    const [right, up, left] = actor.spec.mouth ?? [0.3, 0.85];
    const across = side > 0 ? right : left ?? right;
    this.mouthWaves.position.set(x + side * across * actor.tall * grown, y + up * actor.tall * grown, z + 0.25);
    this.mouthWaves.rotation.z = side > 0 ? 8 * DEG : Math.PI - 8 * DEG;
    this.mouthWaves.userData.play(Math.min(1, loud * 1.6), t, 0.1 * grown, this.plan.reveal.waves * grown);
  },

  hello(run, t, wordsHere) {
    const { plan } = this;
    const top = plan.stand.top;

    // Each calls in turn.
    run.calls.forEach((call, i) => this.once(`call${i}`, call.t0, t, () => {
      const actor = this.actor(call.id);
      run.said = { id: call.id, t0: call.t0, sound: call.sound, long: call.sound + 0.35 };
      actor?.el.emit('performer-calls', { id: call.id }, true);
    }));

    run.who.forEach((id, i) => {
      const actor = this.actor(id);
      if (!actor?.model) return;
      const seat = plan.seats[i];
      const said = run.said?.id === id ? run.said : null;
      const since = said ? t - said.t0 : -1;
      const forward = said ? during(t, said.t0, said.t0 + said.long, 0.3, 0.45) : 0;
      const loud = said ? this.loud(actor.spec, since) : 0;
      const calling = said ? during(since, 0, said.sound, 0.15, 0.3) : 0;
      // A little jump of hello while the voice greets, one after another; and one as each begins to call.
      const jump = hop(t, 0.9 + i * 0.4, 0.5) * 0.09 + (said ? hop(since, 0, 0.42) * 0.13 : 0);
      const grown = plan.hello.grown * (1 + plan.hello.calls * forward) * (1 + 0.035 * loud);
      const yaw = [plan.yaw, plan.yaw * 0.5, -plan.yaw][i] ?? 0;
      const z = seat.z + plan.hello.forward * forward;
      actor.el.object3D.visible = true;
      actor.look.grey.value = 0;
      if (said && !run.over[id]) {
        // How high it is seen to reach as it calls, come forward and at its biggest: its sound is written over that.
        this.pose(actor, 0, 0, 0, 1);
        this.stand(actor, seat.x, top, seat.z + plan.hello.forward, yaw, plan.hello.grown * (1 + plan.hello.calls) * 1.035, 0, 1.05);
        const box = this.seen(actor);
        run.over[id] = { top: box.top, middle: (box.left + box.right) / 2 };
      }
      this.pose(actor, t + i * 1.3, calling, since, loud);
      this.stand(actor, seat.x, top + jump, z, yaw, grown, 0, 1 + 0.05 * loud);
      this.stands[i].position.z = z;
      if (said) {
        const side = yaw >= 0 ? 1 : -1;
        this.fromMouth(actor, seat.x, top + jump, z, grown, side, loud, t);
        const words = plan.words[id]?.say;
        if (words) {
          const [ex, ey, ez] = plan.eye, away = ez - seat.z;
          const over = run.over[id];
          // Over its head, but never so far to the side that a child must turn to read it.
          const room = Math.max(0, plan.hello.within - (plan.sizes?.[id]?.say?.[0] ?? 0.8) / 2 / away);
          const middle = Math.max(-room, Math.min(room, over.middle));
          this.write(words, [ex + middle * away, ey + (over.top + plan.hello.over) * away + jump, seat.z], pop((since - 0.1) / 0.4) * during(t, said.t0, said.t0 + said.long, 0.01, 0.3), wordsHere);
        }
      }
    });
  },

  ask(run, t, wordsHere) {
    const { plan } = this;
    const { step } = run;
    const top = plan.stand.top;
    const answer = this.actor(step.answer);

    // The answer's own sound comes out of the horn when the voice has asked.
    this.once('clue', run.clue, t, () => answer?.el.emit('performer-calls', { id: step.answer }, true));
    // Nobody chose: the answer shows itself.
    if (!run.picked && t >= run.shown) {
      run.picked = { t0: run.shown };
      if (answer && t - run.shown < 0.4) this.say(answer, run.shown);
      else run.said = { id: step.answer, t0: run.shown, sound: run.sound, long: plan.pace.lead + 4.5 };
    }
    const since = run.picked ? t - run.picked.t0 : -1;
    const out = since >= 0;
    // Where the answer goes and how much it grows, and where its words go: measured once, as it comes out.
    if (out && !run.fit && answer?.model) run.fit = this.fit(answer);
    const fit = run.fit ?? { full: 1, x: plan.reveal.seat[0], yaw: plan.reveal.yaw, name: plan.listen.say, say: plan.listen.say };

    // The horn, playing; then it has done its work and goes.
    const heard = t - run.clue;
    const playing = answer && !out ? this.loud(answer.spec, heard) : 0;
    const hornSize = plan.horn.size * (out ? 1 - smooth(since / 0.35) : 1);
    this.horn.visible = hornSize > 0.02;
    this.horn.scale.setScalar(Math.max(0.001, hornSize * (1 + 0.1 * playing)));
    this.horn.position.set(plan.horn.at[0], plan.horn.at[1] + Math.sin(t * 1.4) * 0.012, plan.horn.at[2]);
    this.hornWaves.position.set(this.hornMouth.x + 0.16, this.hornMouth.y, this.hornMouth.z + 0.12);
    this.hornWaves.rotation.z = plan.horn.waves * DEG;
    this.hornWaves.userData.play(out ? 0 : during(heard, 0, run.sound, 0.1, 0.35), t, 0.16, 0.5);

    // The sound, written: it comes out of the horn, and goes to the mouth that made it.
    const words = plan.words[step.answer];
    if (words?.say && heard > 0) {
      const go = out ? smooth((since - 0.15) / 0.9) : 0;
      const at = plan.listen.say.map((v, k) => lerp(v, fit.say[k], go));
      const size = lerp(1, plan.reveal.sayGrown ?? 1, go) * pop(heard / 0.45) * (1 + 0.06 * (out ? 0 : playing));
      this.write(words.say, at, size, wordsHere);
    }
    if (words?.name && out) this.write(words.name, fit.name, pop((since - 0.95) / 0.4), wordsHere);

    run.who.forEach((id, i) => {
      const actor = this.actor(id);
      if (!actor?.model) return;
      const seat = plan.seats[i];
      const home = [plan.yaw, plan.yaw * 0.5, -plan.yaw][i] ?? 0;
      const o = actor.el.object3D;

      if (id === step.answer) {
        const said = run.said?.id === id ? run.said : null;
        const spoke = said ? t - said.t0 : -1;
        const loud = said ? this.loud(actor.spec, spoke) : 0;
        const calling = said ? during(spoke, 0, said.sound, 0.15, 0.3) : 0;
        const go = out ? smooth((since - 0.1) / 1.0) : 0;
        const x = lerp(seat.x, fit.x, go), z = lerp(seat.z, plan.reveal.seat[1], go);
        const yaw = lerp(home, fit.yaw, go);
        const jump = out ? hop(since, 0, 0.45) * 0.12 + hop(since, 1.15, 0.4) * 0.08 : 0;
        const lean = out ? 0 : this.wobble(actor, t);
        const perk = !out && actor.hover && t >= run.gate ? 1.04 : 1;
        const grown = lerp(1, fit.full, go) * perk * (1 + 0.035 * loud);
        o.visible = true;
        actor.look.grey.value = out ? 1 - smooth(since / 0.5) : 1;
        this.pose(actor, t + i * 1.3, calling, spoke, loud);
        this.stand(actor, x, top + jump, z, yaw, grown, lean, 1 + 0.05 * loud);
        this.stands[i].position.set(x, 0, z);
        if (said) this.fromMouth(actor, x, top + jump, z, grown, 1, loud, t);
        return;
      }

      // Not the one: it wobbles if it is chosen, and goes when the answer is out.
      const left = out ? 1 - smooth(since / 0.45) : 1;
      this.stands[i].visible = left > 0.02;
      this.stands[i].scale.setScalar(Math.max(0.001, left));
      o.visible = left > 0.02;
      if (!o.visible) return;
      actor.look.grey.value = 1;
      const perk = !out && actor.hover && t >= run.gate ? 1.04 : 1;
      this.pose(actor, t + i * 1.3, 0, 0, 0);
      this.stand(actor, seat.x, top * left, seat.z, home, left * perk, this.wobble(actor, t));
    });
  },

  /** A gentle "not me": it rocks from side to side and comes to rest. Degrees of lean. */
  wobble(actor, t) {
    const k = t - actor.wrongAt;
    return k < 0 || k > 1.6 ? 0 : Math.sin(k * 10.5) * 12 * Math.exp(-k * 2.6);
  },

  remove() {
    this.el.removeObject3D('whosays');
  },
});
