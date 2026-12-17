/**
 * What every template does the same way.
 *
 * A template is supposed to be the *difference* between one teaching pattern
 * and another — count reveals, compare contrasts, match pairs. Placing an
 * entity and ringing it are not differences; they are the floor all seven
 * stand on. They lived in `identify` and were copied into `explore`, and the
 * copy had already started to drift.
 *
 * So they live here, and a template is left with only the part that is
 * actually its own. `compare.js` is forty lines because this file holds the
 * other two hundred.
 *
 * Nothing here knows what a lesson teaches. It knows how to put a thing in a
 * room and how to point at it.
 */

import { posedBounds } from '../scene/posed-bounds.js';

/**
 * The ring colours.
 *
 * Yellow means "this one" and has meant that since the first lesson. A child
 * who cannot read has learned that cue, so it must never change meaning.
 *
 * Blue is the second thing — what the yellow one is being compared or matched
 * against. It is deliberately cooler and calmer: the eye goes to yellow first,
 * which is the order the narration speaks in.
 */
/** Class on the name cards `ringOn` puts up, so they can be found and cleared. */
const NAME_LABEL = 'name-label';

export const RING = {
  subject: '#ffe14d',
  against: '#7fd4ff',
  wrong: '#ff8a7a',
};

/**
 * One lesson object as an A-Frame entity.
 *
 * `scale` is optional and artistic. It is not a correction: by the time a
 * model reaches this folder it is already 1 unit = 1 metre, standing on its
 * feet and facing +Z. If a lesson ever needs a scale to make a cow look like a
 * cow, the pipeline failed and the fix is at intake.
 *
 * @param {object} object            the lesson's description of it
 * @param {object} [options]
 * @param {boolean} [options.tappable]  give it a hit box and a click handler
 */
export function createObject(object, { tappable = false } = {}) {
  const {
    id, model, build, params,
    position, rotation, scale,
    clip, clipSpeed, wander, orbit, hover, legwalk, blink, visible, arrive, turn,
    audio, script, ring: ringRadius, name, labelAt, contact, aboard, afloat, perform, flex,
  } = object;

  const el = document.createElement('a-entity');

  el.setAttribute('id', id);

  // An object is either downloaded or built. A school tour taps buildings and
  // a maths lesson taps numerals; both are boxes, so the same `build` a stage
  // prop uses works here.
  if (build) el.setAttribute(build, params ?? {});
  else el.setAttribute('gltf-model', `assets/models/${model}.glb`);

  el.setAttribute('position', position);
  el.setAttribute('rotation', rotation ?? '0 0 0');
  el.setAttribute('scale', scale ?? '1 1 1');

  // Every animal carries an idle clip. A still scene reads as a photograph; a
  // moving one reads as film, and that difference is most of what makes a
  // lesson hold a three-year-old's attention.
  if (clip) {
    // Speed belongs to the lesson, not to the model. The same eat cycle is
    // right for a horse and far too fast for a hen, and only the person
    // watching it can say so.
    el.setAttribute('animation-mixer', { clip, timeScale: clipSpeed ?? 1 });
    // So the herd does not breathe in unison.
    el.setAttribute('natural-idle', '');
    // A clip can lift the root off the ground; only animated models need this.
    el.setAttribute('seat-on-ground', '');

    // An animal that should be going somewhere. Without this a walk clip plays
    // on something that never leaves its spot, and the legs and the position
    // contradict each other.
    if (wander) el.setAttribute('wander', wander);
  }

  // A flyer circles the spot the lesson gave it. Not tied to a clip: a bird
  // with only a flap cycle still needs to go somewhere.
  if (orbit) el.setAttribute('orbit', orbit);

  // A small flier that stays where the lesson put it, bobbing, its wings
  // beating: a bee beside a flower. `true` is enough for the usual hover.
  if (hover) el.setAttribute('hover', hover === true ? {} : hover);

  // A walk built here, for a rig whose pack has none. It needs `wander` to
  // know when the animal is moving; on its own it does nothing.
  if (legwalk) el.setAttribute('legwalk', legwalk);

  // Eyes that close now and then, on rigs that have lids or eyeballs.
  if (blink) el.setAttribute('blink', blink);
  // Only wandering animals move; a wanderer with no clip still needs its
  // walk driven, so `wander` is set whether or not there is a clip.
  if (wander && !clip) el.setAttribute('wander', wander);

  // How it comes in when a step first shows it: walks up, flies in, falls,
  // leaps out of the water. A word is enough for the default of that move.
  if (arrive) el.setAttribute('arrive', typeof arrive === 'string' ? { how: arrive } : arrive);

  // A thing shown on its own, turning slowly so all of it is seen. A number is
  // the seconds one turn takes.
  if (turn) el.setAttribute('turn', typeof turn === 'number' ? { period: turn } : turn);

  // A part to play: it flies in and lands, walks, dives, in time with the
  // voice (see behaviours/perform.js). It goes over as text, because A-Frame
  // would read a score's own braces and semicolons as a style.
  if (perform) el.setAttribute('perform', JSON.stringify(perform));

  // A body with no bones, bent all the same: an owl's head, an octopus's arms.
  if (flex) el.setAttribute('flex', flex);

  // In the boat with the child, and carried across the river with them: its
  // place is then measured from the child's seat (see behaviours/aboard.js).
  if (aboard) el.setAttribute('aboard', '');

  // On the water: the ring that points at it lies on the river and not on
  // the river's bed (see `afloat` in builders/riverland.js).
  if (afloat) el.setAttribute('afloat', afloat);

  if (visible === false) el.setAttribute('visible', 'false');

  // A built object sizes its own ring through `highlightAnchor`. A downloaded
  // model cannot — it is a mesh, not a component — so without this an apple
  // gets the 0.9 m ring that was sized for a cow, and on a table that is a
  // hoop round everything at once. The lesson says how big, in metres.
  if (ringRadius) el.dataset.ring = ringRadius;

  // What it is called, shown over it while it is the one being pointed at.
  if (name) el.dataset.name = JSON.stringify(name);

  // Where the name goes, when "above it" is the wrong place. The parts of a
  // face all share one head: a card above the eyes covers the hair, and a card
  // above the mouth covers the nose. Those say where, beside the figure.
  if (labelAt) el.dataset.labelAt = labelAt;

  if (tappable) {
    // A plain box the size of the posed model, added by `tap-target`. The
    // model's own mesh is not the hit target: three.js raycasts a skinned mesh
    // against its bind pose and sails straight past an animal that is plainly
    // on screen.
    el.setAttribute('tap-target', '');

    // The line this object says, carried on the object rather than looked up —
    // a template should not have to search a lesson to answer a tap.
    el.dataset.audio = audio ?? '';
    el.dataset.script = JSON.stringify(script ?? {});
  }

  // What makes a thing look like it is standing on the grass rather than
  // hovering over it. Sized from its own footprint once it loads. A thing that
  // stands on nothing — a number hung on a board, a box that lights up — says
  // `contact: false`, as a stage prop does, or it gets a dark disc in mid-air.
  if (contact !== false) el.setAttribute('contact-shadow', '');

  return el;
}

/** Place everything the lesson will ever show. Steps never add geometry. */
export function placeAll(stage, lesson, options) {
  // Anything a step can switch on starts off. Otherwise everything is up for
  // the frame before the first step hides it — and a thing that is meant to
  // arrive has already been seen standing there.
  const switchable = switchableSet(lesson);
  for (const object of lesson.objects) {
    const el = createObject(object, options);
    if (switchable.has(object.id)) el.setAttribute('visible', 'false');
    stage.appendChild(el);
  }
}

export function clearHighlights(stage) {
  for (const child of [...stage.children]) {
    if (child.classList.contains(NAME_LABEL)) stage.removeChild(child);
    else child.removeAttribute('highlight');
  }
}

/**
 * Ring one object.
 *
 * Silent when the id is missing rather than throwing: the validator has
 * already checked that every id a step names exists, so a miss here means the
 * scene is mid-teardown, and a lesson ending must not throw.
 */
export function ring(stage, id, color = RING.subject) {
  if (!id) return;
  ringOn(stage.querySelector(`#${CSS.escape(id)}`), color);
}

/** Ring an element, at the size its lesson asked for if it asked. */
export function ringOn(el, color = RING.subject) {
  if (!el) return;

  // `ring` is in metres on the table. The ring itself hangs off the object, so
  // it inherits the object's scale — and an object shown at four times life
  // size drew a ring four times too big, which came out as a yellow disc the
  // width of the room. Divide the scale back out.
  const metres = Number(el.dataset.ring);
  const radius = metres ? metres / (el.object3D.scale.x || 1) : 0;
  el.setAttribute('highlight', radius ? { color, radius } : { color });

  // Only the thing being named gets its name. The blue ring is what it is
  // being compared against, and two labels at once is a caption competition.
  if (color === RING.subject) showName(el);
}

/**
 * The name, over the object, in the scene.
 *
 * The teacher's tablet has always shown the script line. The child in the
 * headset saw a ring and heard nothing — without a teacher reading aloud, a
 * ringed apple is just an apple with a ring round it. A lesson a child can
 * follow on their own has to say what the thing is where the child is looking.
 *
 * English above, Hindi below: these are LKG and UKG children, learning to read
 * both, and the picture-with-its-word is the oldest flashcard there is. It is
 * a `glyph` card, so Hindi with matras is shaped correctly by the same path
 * the matra lesson uses.
 *
 * Placed on the stage rather than inside the object, so an object shown at
 * two and a half times life size does not also blow its label up with it.
 */
const bounds = new THREE.Box3();
const vertex = new THREE.Vector3();

/**
 * The top of the model as it stands now, in world space.
 *
 * `Box3.setFromObject` measures a skinned animal as it was modelled, not as
 * its skeleton holds it. That put the elephant's name at its belly and the
 * giraffe's two metres over its head. The vertices have to be asked directly,
 * the way `seat-on-ground` asks for the lowest one; every fifth is plenty for
 * a height.
 */
function posedTop(root) {
  let top = -Infinity;

  root.updateWorldMatrix(true, true);
  root.traverse((object) => {
    if (!object.isMesh) return;

    if (!object.isSkinnedMesh) {
      bounds.setFromObject(object);
      if (bounds.max.y > top) top = bounds.max.y;
      return;
    }

    const count = object.geometry?.getAttribute('position')?.count ?? 0;
    for (let i = 0; i < count; i += 5) {
      object.getVertexPosition(i, vertex);
      object.localToWorld(vertex);
      if (vertex.y > top) top = vertex.y;
    }
  });

  return top;
}

/**
 * A name card that stays over an animal that walks.
 *
 * The card is placed once, where the animal stood when it was named. An animal
 * that then strolls off leaves its name hanging over empty grass — and in
 * `explore` it strolls straight to the child. So the card copies the animal's
 * place on the ground every frame; its height it keeps.
 */
AFRAME.registerComponent('name-follow', {
  schema: { type: 'selector' },
  tick() {
    const target = this.data?.object3D;
    if (!target) return;
    this.el.object3D.position.x = target.position.x;
    this.el.object3D.position.z = target.position.z;
  },
});

/**
 * A name card that is always square to whoever is looking.
 *
 * It used to be turned once, to face the middle of the stage. Over a fire
 * engine off to the right and three metres up, that is a card seen from below
 * and from one side, and on the teacher's screen it drew as a plank sloping
 * uphill. Turned with the viewer's head instead — about the upright axis only,
 * so tilting the head does not tilt the words — its edges are level wherever
 * it is and wherever the viewer looks.
 */
const gaze = new THREE.Quaternion();
const heading = new THREE.Euler();

AFRAME.registerComponent('name-level', {
  tick() {
    const camera = this.el.sceneEl?.camera;
    if (!camera) return;
    camera.getWorldQuaternion(gaze);
    heading.setFromQuaternion(gaze, 'YXZ');
    this.el.object3D.rotation.set(0, heading.y, 0);
  },
});

/**
 * Where a name can go without a letter standing in front of it.
 *
 * Only asked where a lesson hangs big letters in the air (`letter3d`). The
 * letters fill the sky over the things they stand for, and a card "above the
 * thing" then goes up behind a letter: "Fire engine" lost its first four
 * characters behind the small f, "Elephant" was wholly behind the E.
 *
 * Everything is worked out as the viewer sees it — a point's place across and
 * up the view, `u` and `v`, is its offset from the eye divided by how far
 * ahead it is — because a letter and a card are at different distances and
 * only overlap from where the child stands.
 *
 * In order of preference: over the thing; over it but slid sideways clear of
 * the letter, while it is still over some part of the thing; beside the thing,
 * under the letters.
 */
const eye = new THREE.Vector3();
const corner = new THREE.Vector3();
const letterBox = new THREE.Box3();
// Daylight between a card and a letter, across and up, as a fraction of the
// distance. More of it up and down: a letter bobs twelve centimetres.
const CLEAR = { u: 0.016, v: 0.03 };
// How far to either side of straight ahead a moved card may reach, the same way.
const WIDE = 0.76;
// And how far up any card may reach: about 38 degrees.
const HIGH = 0.78;

function lettersInView(stage, except) {
  const rects = [];
  for (const letter of stage.querySelectorAll('[letter3d]')) {
    if (letter === except || letter.getAttribute('visible') === false) continue;
    const mesh = letter.components.letter3d?.mesh;
    if (!mesh) continue;
    letterBox.setFromObject(mesh);
    const rect = { u1: Infinity, u2: -Infinity, v1: Infinity, v2: -Infinity };
    for (let i = 0; i < 8; i += 1) {
      corner.set(i & 1 ? letterBox.max.x : letterBox.min.x, i & 2 ? letterBox.max.y : letterBox.min.y, i & 4 ? letterBox.max.z : letterBox.min.z);
      const ahead = eye.z - corner.z;
      if (ahead <= 0.1) continue;
      const u = (corner.x - eye.x) / ahead;
      const v = (corner.y - eye.y) / ahead;
      rect.u1 = Math.min(rect.u1, u); rect.u2 = Math.max(rect.u2, u);
      rect.v1 = Math.min(rect.v1, v); rect.v2 = Math.max(rect.v2, v);
    }
    // A letter sways and bobs; give it room to.
    if (rect.u1 < rect.u2) rects.push({ u1: rect.u1 - CLEAR.u, u2: rect.u2 + CLEAR.u, v1: rect.v1 - CLEAR.v, v2: rect.v2 + CLEAR.v });
  }
  return rects;
}

/**
 * @param {object} block   the cards as one block: `x` its middle, `y` its foot, `z`, `width`, `height`
 * @param {object} thing   the named thing's own box on the stage: `min`, `max`
 * @returns {{x: number, y: number, z: number}} where the block's foot goes
 */
function clearOfLetters(stage, el, block, thing) {
  const scene = stage.sceneEl;
  if (!scene?.camera) return block;
  scene.camera.getWorldPosition(eye);
  const letters = lettersInView(stage, el);
  if (!letters.length) return block;

  // What else a name must not be put behind: whatever the land rules out (its
  // trees — but a tree only hides a card that is further off than it is), and
  // the top of the view, where a card runs off the teacher's screen.
  const ruledOut = JSON.parse(stage.dataset.nameKeepOut || '[]')
    .filter((area) => area.behind == null || block.z < area.behind)
    .map((area) => ({ u1: area.u[0], u2: area.u[1], v1: area.v[0], v2: area.v[1] }));
  letters.push(...ruledOut, { u1: -99, u2: 99, v1: HIGH, v2: 99 });

  const seen = (x, y, z) => {
    const ahead = Math.max(0.1, eye.z - z);
    return {
      u1: (x - block.width / 2 - eye.x) / ahead, u2: (x + block.width / 2 - eye.x) / ahead,
      v1: (y - eye.y) / ahead, v2: (y + block.height - eye.y) / ahead,
    };
  };
  const hits = (a, b) => a.u1 < b.u2 && a.u2 > b.u1 && a.v1 < b.v2 && a.v2 > b.v1;
  const free = (x, y, z) => { const r = seen(x, y, z); return !letters.some((l) => hits(r, l)); };

  // A tall thing's front is nearer than its middle, where the card hangs,
  // and from below it stands higher in the view than its height says: the
  // fire engine's water gun poked up through its own name. Lift the card
  // until it clears the top of the thing as the child sees it.
  const ahead = Math.max(0.1, eye.z - block.z);
  const front = Math.max(0.1, eye.z - thing.max[2]);
  if (thing.max[1] > eye.y && Math.abs(block.x - (thing.min[0] + thing.max[0]) / 2) < 0.01) {
    block = { ...block, y: Math.max(block.y, eye.y + ((thing.max[1] - eye.y) / front + 0.015) * ahead) };
  }

  if (free(block.x, block.y, block.z)) return block;

  // Not out to the edge of the view, where the land keeps its trees: a name
  // half behind a palm trunk is no better than one half behind a letter.
  const inView = (x) => Math.max(Math.abs(x - block.width / 2 - eye.x), Math.abs(x + block.width / 2 - eye.x)) / ahead <= WIDE;

  // Slid sideways, to just past the edge of each letter in turn, nearest first.
  const slides = letters
    .flatMap((l) => [eye.x + (l.u2 + 0.001) * ahead + block.width / 2, eye.x + (l.u1 - 0.001) * ahead - block.width / 2])
    .filter((x) => inView(x) && free(x, block.y, block.z))
    .sort((a, b) => Math.abs(a - block.x) - Math.abs(b - block.x));

  // Taken while a good part of the card is still over the thing it names —
  // and never far: "Ship" slid ten metres along its ship was a name in the
  // sky beside the letter, belonging to nothing.
  const reach = Math.min((thing.max[0] - thing.min[0]) / 2 + block.width * 0.3, block.width * 0.6);
  if (slides.length && Math.abs(slides[0] - block.x) <= reach) return { ...block, x: slides[0] };

  // Beside the thing, its top level with the thing's top — or lower, if a
  // letter hangs over that spot too, down to standing on the sand. The outer
  // side first: the middle of the beach is where the next thing will arrive.
  const gap = block.height * 0.2;
  const outward = block.x >= eye.x ? 1 : -1;
  for (const side of [outward, -outward]) {
    const x = side > 0 ? thing.max[0] + gap + block.width / 2 : thing.min[0] - gap - block.width / 2;
    if (!inView(x)) continue;
    const r = seen(x, 0, block.z);
    const over = letters.filter((l) => l.u1 < r.u2 && l.u2 > r.u1);
    const ceiling = over.length ? eye.y + Math.min(...over.map((l) => l.v1)) * ahead - 0.001 : Infinity;
    const y = Math.max(0.08, Math.min(thing.max[1], ceiling) - block.height);
    if (free(x, y, block.z)) return { ...block, x, y };
  }

  // Over it but well to one side; and if even that is shut, where it was.
  return slides.length ? { ...block, x: slides[0] } : block;
}

function showName(el) {
  const stage = el.parentNode;
  if (!stage || !el.dataset.name) return;

  const name = JSON.parse(el.dataset.name);
  const lines = [name.hi, name.en].filter(Boolean);   // bottom line first

  // A thing that is still on its way in is named when it gets there. Its name
  // over the spot it is walking towards, before it is there, is a card over
  // empty sand — and the step that names it is the step that shows it, so the
  // ring is set before the entrance has even begun.
  const arrive = el.components.arrive;
  if (arrive && (el.getAttribute('visible') === false || arrive.arriving())) {
    el.addEventListener('arrived', () => {
      if (!el.hasAttribute('highlight') || el.parentNode !== stage) return;
      for (const card of stage.querySelectorAll(`.${NAME_LABEL}`)) card.remove();
      showName(el);
    }, { once: true });
    return;
  }

  // Top of the object as it stands now, scale and all. A model that has not
  // arrived yet has no box; a hand's height is a fair guess until it does.
  // The first step can start before the model has arrived. The ring and the
  // contact shadow are already there, so measuring finds *something* — a box
  // two centimetres tall — and the card goes up inside the apple. Guess for
  // now, and put it up again, properly, once there is a mesh to measure.
  const waiting = el.hasAttribute('gltf-model') && !el.getObject3D('mesh');
  const peak = waiting ? NaN : posedTop(el.object3D);
  const base = el.object3D.position;

  if (waiting) {
    el.addEventListener('model-loaded', () => {
      if (!el.hasAttribute('highlight') || el.parentNode !== stage) return;
      for (const card of stage.querySelectorAll(`.${NAME_LABEL}`)) card.remove();
      showName(el);
    }, { once: true });
  }
  // A thing that keeps leaping is named above the top of its leap, or the
  // fish jumps into its own name every few seconds.
  const leap = arrive?.data.how === 'leap' && arrive.again ? arrive.from : 0;
  const top = (Number.isFinite(peak) ? peak - stage.object3D.getWorldPosition(new THREE.Vector3()).y : base.y + 0.2) + leap;

  // Sized by how far away it is. An 8 cm card is right over an apple at arm's
  // length and unreadable over a snowman seven metres off — it was there, and
  // nobody could have known. The child sits at the stage's origin, so distance
  // from the origin is distance from the eye, and the card grows with it to
  // stay about the same size in view.
  const beside = el.dataset.labelAt?.split(' ').map(Number);
  const at = beside ? { x: beside[0], z: beside[2] } : base;
  const foot = beside ? beside[1] : top;

  // A land may ask for smaller names (`names.size` in its kit). Under letters
  // three metres tall the name is the second thing to read, not the first,
  // and at full size "Fire engine" was wider than the fire engine.
  const size = Number(stage.dataset.nameSize) || 1;
  // From where the child IS, which is the middle of the land unless the
  // lesson has walked or ferried them somewhere else in it (see travel.js).
  const seat = stage.components?.travel?.here ?? { x: 0, z: 0 };
  const away = Math.hypot(at.x - seat.x, at.z - seat.z);
  const grow = Math.max(1, away / 0.9) * size;

  const heights = lines.map((_, i) => (i === lines.length - 1 ? 0.085 : 0.075) * grow);

  // Where the cards go: over the thing, unless a lesson's big letters are in
  // the way (see `clearOfLetters`). A lesson that says where (`labelAt`) is
  // taken at its word, and a card that follows a walking animal stays over it.
  let spot = { x: at.x, y: foot + 0.05 * grow, z: at.z };
  // A walking animal takes its name with it, and so does the boatman who is
  // being carried across the river in the child's boat.
  const follows = !beside && (el.hasAttribute('wander') || el.hasAttribute('aboard')) && el.id;
  if (!beside && !follows && !waiting) {
    // The thing itself, not the ring and the dark patch hung on it: those are
    // wider than it is and would push the card off to one side of nothing.
    const thing = posedBounds([el.getObject3D('mesh') ?? el.object3D], stage.object3D);
    if (thing) {
      // A leaper needs the room its leap takes, or its name goes beside where
      // it rests and it jumps through the card.
      thing.min[0] -= leap * 0.4;
      thing.max[0] += leap * 0.4;
      thing.max[1] += leap;
      spot = clearOfLetters(stage, el, {
        ...spot,
        width: Math.max(...lines.map((text, i) => nameWidth(text, heights[i]))),
        height: (0.095 * (lines.length - 1)) * grow + heights[heights.length - 1],
      }, thing);
    }
  }

  lines.forEach((text, i) => {
    const english = i === lines.length - 1;
    const card = document.createElement('a-entity');
    card.classList.add(NAME_LABEL, 'prop');
    card.setAttribute('glyph', {
      char: text,
      height: heights[i],
      // The ring's own yellow, so the name and the ring read as one gesture —
      // and because a white card over snow, or against a pale sky, vanishes.
      card: english ? '#ffe14d' : '#fff3b0',
    });
    card.setAttribute('position', `${spot.x} ${spot.y + i * 0.095 * grow} ${spot.z}`);
    // Square to the viewer, and kept so as they look about.
    card.setAttribute('name-level', '');
    if (follows) card.setAttribute('name-follow', `#${CSS.escape(el.id)}`);
    stage.appendChild(card);
  });
}

/** How wide `glyph` will make a card for these words: its own sum, kept in step with `cardWidth` there. */
function nameWidth(text, height) {
  const glyphs = [...text].filter((c) => !/[\u093a-\u094f\u0955-\u0957\u0962\u0963\u093c]/.test(c)).length || 1;
  return glyphs === 1 ? height : height * (0.54 * glyphs + 0.4);
}

export function find(stage, id) {
  return id ? stage.querySelector(`#${CSS.escape(id)}`) : null;
}

/**
 * Show and hide, for the templates that reveal things as they go.
 *
 * The rule is deliberately narrow: only objects some step names in a `show`
 * list can be switched at all — the **switchable set**, worked out once when
 * the lesson is built. Everything else is scenery and is never touched, so a
 * lesson that does not use `show` behaves exactly as it always did.
 *
 * Without that rule, one lesson using `show` would hide every object in every
 * lesson that does not.
 */
export function applyShow(stage, lesson, step) {
  const switchable = switchableSet(lesson);
  if (!switchable.size) return;

  const showing = new Set(step?.show ?? []);
  for (const id of switchable) {
    const el = find(stage, id);
    if (!el) continue;
    const show = showing.has(id);
    const was = el.getAttribute('visible') !== false;
    el.setAttribute('visible', show);
    // The moment a thing first appears is the moment it arrives. Anything
    // that has an entrance — a walk-in, a fall, a drop from the sky — starts
    // it on this.
    if (show && !was) el.emit('shown', { id }, false);
  }
}

/**
 * Every id any step asks to show — worked out once and remembered.
 *
 * Cached on the lesson object rather than recomputed each step: `applyStep`
 * runs on every step of every lesson, and this is the same answer every time.
 */
const sets = new WeakMap();

export function switchableSet(lesson) {
  let set = sets.get(lesson);
  if (set) return set;

  set = new Set(lesson.steps.flatMap((step) => step.show ?? []));
  sets.set(lesson, set);
  return set;
}

/** Explicit per-id visibility, for steps that name objects directly. */
export function applyVisible(stage, map = {}) {
  for (const [id, shown] of Object.entries(map)) {
    find(stage, id)?.setAttribute('visible', shown);
  }
}

export function teardown(stage) {
  stage.innerHTML = '';
}
