/**
 * Driving the scene from the message stream.
 *
 * Listens on the transport, keeps the session honest about sequence numbers,
 * and asks the template to build or to step. It is the only thing that touches
 * both the wire and the scene graph.
 *
 * Deliberately NOT an A-Frame component. It has no attributes and nothing to
 * do per frame, so registering it as one would buy a `tick` we never use and a
 * schema we never read. It takes its collaborators through the constructor
 * instead, which is what makes it testable with `LocalTransport`.
 */

import { TOPIC } from './core/transport.js';

/**
 * How long the animal gets before the narrator starts.
 *
 * Sound effects are trimmed to four seconds at intake, but most are shorter.
 * Two and a half is long enough for the animal to land and short enough that a
 * child does not lose interest before the sentence arrives.
 */
const SOUND_LEAD_MS = 2500;

/**
 * How long to wait for a called animal before speaking anyway.
 *
 * Walking the length of a yard at a grazing pace takes a while, and the child
 * is watching it happen — that is the point. But an animal that cannot get
 * there, because something is in the way or it was already close, must not
 * leave the lesson silent.
 */
const ARRIVAL_TIMEOUT_MS = 15000;

/**
 * The longest a lesson may stay in the dark to get ready (see `#getReady`).
 *
 * A courtesy must never be able to stop the thing it was decorating: a page
 * that is not being drawn, or a file that never comes, and the step begins all
 * the same. Usually it takes about one second. The teacher's clock is already
 * running for the step, so this time comes off the quiet end of it; before,
 * the voice came just as late, because it had to wait for the first picture.
 */
const READY_LIMIT_MS = 5000;
import { loadLesson } from './core/lesson-loader.js';
import { takeSeat } from './core/headset-seat.js';
import { getTemplate } from './templates/index.js';

/**
 * Load a clip into a channel and play it as soon as it is in.
 *
 * Through the component, never the element's own `src`. Set that way, the
 * component sees the new clip at once, notes that it is still loading, and
 * plays it the moment it arrives. Set through an `<a-sound>` primitive's
 * attribute instead, the component heard about the clip a tick later and
 * the play order given here landed on the previous clip — every line after
 * a lesson's first was silent.
 */
function play(channel, src) {
  if (!channel?.components?.sound) return;
  // Every sound, in the log: how a check (and a person reading the log)
  // knows the narration played, and in which language.
  console.log(`lesson ♪ playing: ${src}`);
  channel.setAttribute('sound', 'src', src);
  channel.components.sound.playSound();
}

export class LessonSync {
  #transport;
  #session;
  #elements;

  #template = null;
  #onChoice = null;
  #narrationTimer = null;

  /** Holds a step's voice back until the child has walked to where the step is (see `#walkTo`). */
  #voiceTimer = null;

  /**
   * The teacher has paused. Sound that was playing is held where it is, and
   * a line due while paused (an animal arriving, a step's voice) waits, by
   * channel, until she carries on: nothing is said that the class misses.
   */
  #paused = false;
  #volume = 1; // the teacher's volume, 0 to 1
  #musicShare = 0.2; // the lesson music's share of it
  #held = new Map(); // channel → clip still to play once unpaused

  /** The step the child was last stood at in this lesson, or null: the first place is arrived at, not walked to. */
  #stoodAt = null;
  #awaiting = null;
  /** Whether the last sound was an animal's own call, which stops with its step. */
  #calling = false;
  #loaded = null; // { lesson, stage } currently built
  #readying = null; // the one in `#loaded` that is still getting ready in the dark, if it asked to
  #skyColour = null; // remembered so blackout can be undone

  /**
   * @param {object} deps
   * @param {import('../core/transport.js').Transport} deps.transport
   * @param {import('../core/session.js').Session} deps.session
   * @param {{scene, stage, ground, voice}} deps.elements
   */
  constructor({ transport, session, elements }) {
    this.#transport = transport;
    this.#session = session;
    this.#elements = elements;
  }

  start() {
    // `#onState` is async, and a rejection inside a transport callback has
    // nowhere to go — the scene silently stays empty while the control bar
    // says everything is fine. Anything that fails while building a lesson has
    // to be visible, so it is caught here and raised on the scene.
    this.#transport.subscribe(TOPIC.state, (message) =>
      this.#onState(message).catch((error) => this.#fail(error))
    );
    this.#transport.subscribe(TOPIC.command, (message) => this.#onCommand(message));

    // In `explore` the child picks what happens next, so the audio cue comes
    // from a choice rather than from a step. The template announces the
    // choice; playing it stays here, with the rest of the narration.
    this.#elements.stage.addEventListener('explore-chose', (event) => {
      console.log(`lesson ✓ chose: ${event.detail.id}`);
      this.#speak(event.detail.id, event.detail.walking);
      this.#onChoice?.(event.detail);
    });

    // In `identify` the teacher's step calls an animal over; its sound plays
    // as it sets off, the way a tapped animal's does. The narration stays
    // with the step.
    this.#elements.stage.addEventListener('identify-called', (event) => {
      console.log(`lesson ✓ called over: ${event.detail.id}`);
      this.#sound(event.detail.id);
    });
    // A thing that walked, flew or fell in makes its noise when it gets there.
    // Only the first time: a dolphin that leaps every few seconds does not
    // squeak every few seconds.
    this.#elements.stage.addEventListener('arrived', (event) => {
      if (!event.detail.first) return;
      console.log(`lesson ✓ arrived: ${event.detail.id}`);
      this.#sound(event.detail.id);
    });
    // An animal with a part to play (behaviours/perform.js) calls when its part
    // says so: the crow caws once the voice has finished with it.
    this.#elements.stage.addEventListener('performer-calls', (event) => {
      console.log(`lesson ✓ calls: ${event.detail.id}`);
      this.#calling = true;
      this.#sound(event.detail.id);
    });
    // An animal that was called speaks on arrival, not on being picked.
    this.#elements.stage.addEventListener('wander-arrived', (event) => {
      if (event.detail.id === this.#awaiting) this.#narrate(event.detail.id);
    });
  }

  /** The object's own noise, if the lesson gave it one. */
  #sound(id) {
    const object = this.#loaded?.lesson.objects.find((o) => o.id === id);
    const sfx = this.#elements.sfx;
    if (!object?.sound || !sfx) return;
    sfx.components?.sound?.stopSound();
    this.#play(sfx, `assets/sfx/${object.sound}`);
  }

  /** Loud, not silent: a content error must reach the person who can fix it. */
  #fail(error) {
    console.error('[lesson-sync]', error);
    this.#elements.scene.emit('lesson-error', { message: error.message }, true);
  }

  /** The teacher's control bar subscribes to this, to show what the child chose. */
  onChoice(handler) {
    this.#onChoice = handler;
  }

  /**
   * A full state message: "you are on step 3 of this lesson".
   *
   * Never "advance". A headset that missed five messages still lands in the
   * right place, and one that arrives late is handed the retained message and
   * catches up without a line of reconnect logic of our own.
   */
  async #onState(message) {
    // Session decides whether this is news. A lower sequence number is a
    // straggler that overtook a newer message; dropping it is the whole
    // protection against a scene jumping backwards.
    if (!this.#session.apply(message)) {
      console.log(`lesson · ignored stale state ${message.seq} (already at ${this.#session.seq})`);
      return;
    }
    // "The class is nowhere": the lesson finished or the teacher stopped it.
    if (message.lesson === null) {
      console.log('lesson ✓ stopped, back to waiting');
      this.#clear();
      return;
    }
    console.log(`lesson ✓ ${message.lesson ?? this.#session.lesson}, step ${message.step ?? this.#session.step}`);

    // A new lesson is a new land, and swapping one for the other in a single
    // frame is a hard cut with the child's head halfway through a turn. Go
    // dark first, rebuild behind the black, then come back.
    if (message.lesson && message.lesson !== this.#loaded?.lesson.id) {
      const fade = this.#fade();

      // Started, never awaited.
      //
      // Waiting on the fade made the lesson's arrival depend on the fade
      // finishing, and a fade only advances while the scene is ticking. Any
      // frame the renderer misses — a hidden tab, a stalled load — and the
      // build never began: a black screen with nothing behind it and no way
      // out of it. The fade is a courtesy, and a courtesy must never be able
      // to stop the thing it was decorating.
      fade?.to(1);

      await this.#buildLesson(message.lesson);

      // Only a lesson that asks for it. Every other one gets null here, and
      // goes straight on to its step.
      const ready = this.#getReady();
      if (ready) {
        const mine = this.#loaded;
        this.#readying = mine;
        await ready;
        if (this.#readying === mine) this.#readying = null;
        // Stopped, or sent to another land, while it was dark. The other land
        // has a fade of its own; with no land at all, let the light back.
        if (this.#loaded !== mine || this.#session.lesson !== mine.lesson.id) {
          if (this.#session.lesson === null) fade?.to(0);
          return;
        }
        this.#applyStep();
        // Everything is there and has been drawn: no beat in the dark.
        fade?.to(0);
        return;
      }

      this.#applyStep();

      // A beat in the dark. `#buildLesson` returns when the lesson is placed,
      // not when its models have arrived — without this the first frames of a
      // new land are a room with no furniture in it.
      await new Promise((resolve) => setTimeout(resolve, 220));
      fade?.to(0);
      return;
    }

    // The class moved on while this lesson was getting ready: it begins, in a
    // moment, at the step the class is on by then.
    if (this.#readying && this.#readying === this.#loaded) return;

    this.#applyStep();
  }

  /**
   * A lesson may ask for a moment to get ready in the dark, before its step
   * begins (builders/get-ready.js): its component has a method `getReady`.
   * Nothing else about the step changes: its number, its `at` and the order of
   * messages are the same, it only begins when the picture can move.
   *
   * @returns {Promise<void> | null} null when nobody asks, and then nothing waits
   */
  #getReady() {
    const { stage } = this.#elements;
    const asks = (name) => typeof window.AFRAME?.components[name]?.Component.prototype.getReady === 'function';
    const built = [...(this.#loaded?.stage.props ?? []), ...(this.#loaded?.lesson.objects ?? [])].map((thing) => thing.build);
    const names = [...new Set(built)].filter((name) => name && asks(name));
    if (!names.length) return null;

    const index = this.#session.step;
    stage.emit('lesson-wait', { index, at: this.#beginsAt(index) }, false);

    const all = names.flatMap((name) => [...stage.querySelectorAll(`[${name}]`)].map(async (el) => {
      if (!el.hasLoaded) await new Promise((resolve) => el.addEventListener('loaded', resolve, { once: true }));
      await el.components[name]?.getReady({ lang: this.#session.lang });
    }));
    const done = Promise.all(all).catch((error) => console.error('[lesson-sync] getting ready:', error));
    return Promise.race([done, new Promise((resolve) => setTimeout(resolve, READY_LIMIT_MS))]);
  }

  /** How far into the lesson a step begins, in seconds, were every step before it to run its full time. */
  #beginsAt(stepIndex) {
    return this.#loaded.lesson.steps.slice(0, stepIndex).reduce((sum, s) => sum + (s.duration ?? 0), 0) / 1000;
  }

  /** Take the lesson away and go quiet, so the same one can be built again. */
  #clear() {
    const { stage, voice, sfx } = this.#elements;
    clearTimeout(this.#narrationTimer);
    clearTimeout(this.#voiceTimer);
    this.#paused = false;
    stage?.emit('lesson-pause', { paused: false }, false);
    this.#held.clear();
    for (const channel of [voice, sfx]) channel?.components?.sound?.stopSound();
    this.#music(null);
    if (this.#template) this.#template.teardown(stage);
    this.#template = null;
    this.#loaded = null;
    if (this.#readying) stage?.emit('lesson-wait', { over: true }, false);
    this.#readying = null;
    // A lesson that walked the child through its land leaves the land slid
    // away from the middle. Put it back: what is shown next (the menu of
    // lands, another lesson) is laid out round the middle.
    stage?.components?.travel?.go('0 0 0', { atOnce: true });
    this.#stoodAt = null;
    takeSeat(null);
  }

  /** The fade, if this build has one. Absent is not an error — just no fade. */
  #fade() {
    return document.querySelector('[view-fade]')?.components?.['view-fade'] ?? null;
  }

  async #buildLesson(lessonId) {
    const { stage: stageEl } = this.#elements;

    if (this.#template) this.#template.teardown(stageEl);
    this.#stoodAt = null;

    const loaded = await loadLesson(lessonId);
    this.#template = getTemplate(loaded.lesson.template);
    console.log(`lesson ✓ built: ${loaded.lesson.id} (${loaded.lesson.template}, ${loaded.lesson.objects.length} objects, ${loaded.lesson.steps.length} steps)`);

    this.#dressStage(loaded.stage);
    this.#template.build(stageEl, loaded);
    // A wide lesson is watched from a little further back in a headset, so
    // that the lens holds all of it (core/headset-seat.js).
    takeSeat(loaded.lesson.id);

    // Lesson objects sit on the ground the same way the kit's props do. The
    // template places them; how they meet the ground is the stage's business.
    //
    // An object may opt out of the sun's shadow pass (`castShadow: false`), as
    // a prop can. The checker has always counted it that way; until now the
    // scene ignored it and drew the second pass regardless.
    //
    // And out of the dark patch (`contact: false`), also as a prop can: a kite
    // in the air and a starfish lying flat are not standing on anything.
    const objects = new Map(loaded.lesson.objects.map((object) => [object.id, object]));
    for (const el of stageEl.children) {
      if (el.classList.contains('prop')) continue;
      const object = objects.get(el.id);
      this.#groundIt(el, loaded.stage, object?.castShadow !== false, object?.contact !== false);
    }

    this.#loaded = loaded;
    this.#music(loaded.lesson.music);
  }

  /**
   * A lesson's own music, e.g. the music box under a lullaby: on a loop, soft,
   * under the voice, for as long as the lesson is open. `null` stops it.
   * `music.volume` is its share of the teacher's volume, so the voice stays on top.
   */
  #music(music) {
    const channel = this.#elements.music;
    const sound = channel?.components?.sound;
    if (!sound) return;
    sound.stopSound();
    delete channel.dataset.heldMidway;
    this.#musicShare = music?.volume ?? 0.2;
    if (!music) return;
    channel.setAttribute('sound', 'volume', this.#musicShare * this.#volume);
    this.#play(channel, `assets/music/${music.src}`);
  }

  /**
   * The land: ground plane, sky, and the kit's reused props.
   *
   * Props are built here rather than by the template because they belong to
   * the stage kit, not to the lesson. Two kits dress eleven lessons; a template
   * that placed its own trees would undo that.
   */
  #dressStage(stage) {
    const { ground, stage: stageEl, scene } = this.#elements;

    // `sky` may be a colour or a { top, horizon, sun } description. Both are
    // data; the shader does not care which the kit chose.
    this.#skyColour = stage.sky;
    this.#paintSky(stage.sky);

    // Ground is a full material, not one image — see pbr-ground.
    //
    // The kit's ground block IS the component's data, so it is passed straight
    // through. Listing the fields here instead meant every new one — `stripes`
    // was the first — silently never arrived, and the kit looked wrong for a
    // reason nothing reported.
    // A land may have no ground. Space is the case that forced this: there is
    // nothing to stand on out there, and a 140-metre grass plane under the
    // solar system is not a small mistake.
    //
    // And a land whose ground rises all round the child (`dunes`) has that
    // rise lying over the whole of the flat plane, a centimetre above it. The
    // plane is then never seen, and drawing it anyway shaded every pixel of
    // ground twice and made the two sheets flicker against each other far off.
    const covered = (stage.props ?? []).some((prop) => prop.build === 'dunes' && (prop.params?.radius ?? 110) >= 100);
    ground.setAttribute('visible', Boolean(stage.ground) && !covered);

    if (stage.ground) {
      ground.setAttribute(
        'pbr-ground',
        typeof stage.ground === 'string' ? { color: stage.ground } : stage.ground
      );
    }

    // Fog tinted to the horizon is the cheapest distance cue there is: distant
    // trees fade into the sky instead of standing out as cut-outs. It also
    // hides the edge of the ground plane for free.
    // How sharp the shadows are. The shadow map is one fixed-size picture
    // stretched over a box; a land whose things all sit close in can ask for
    // a tighter box and a bigger map, and its shadow edges stop looking like
    // steps — which in a headset they did.
    // How big the land wants its name cards (see `showName`): 1 if it does
    // not say. Kept on the stage element, where the templates can read it.
    stageEl.dataset.nameSize = stage.names?.size ?? 1;
    // Parts of the view a name must stay out of — on the beach, the palms.
    stageEl.dataset.nameKeepOut = JSON.stringify(stage.names?.keepOut ?? []);
    // How high over flat ground the ring and the dark patch lie; 0 if the
    // land does not say, and they then hang on the thing as they always did.
    stageEl.dataset.markHeight = stage.shadow?.contactLift ?? 0;

    scene.setAttribute('scene-look', {
      shadowExtent: stage.shadow?.extent ?? 28,
      shadowMapSize: stage.shadow?.mapSize ?? 2048,
      shadowCentre: stage.shadow?.centre ?? '0 0 0',
    });

    if (stage.fog) {
      scene.setAttribute('fog', {
        type: 'linear',
        color: stage.fog.color,
        near: stage.fog.near ?? 14,
        far: stage.fog.far ?? 62,
      });
    } else {
      scene.removeAttribute('fog');
    }

    // Light belongs to the land, not to the shell: an indoor kit is a
    // different hour of a different day from a field at noon.
    this.#aimSun(stage);

    this.#standWhereTheLandSays(stage);

    for (const prop of stage.props ?? []) {
      const el = document.createElement('a-entity');

      // A prop is either downloaded or built. Buildings are boxes, so they are
      // cheaper and more controllable made from numbers than fetched — and a
      // curriculum that needs a school, a home, a shop and a health centre
      // needs the same shape four times with different numbers.
      if (prop.build) el.setAttribute(prop.build, prop.params ?? {});
      else el.setAttribute('gltf-model', `assets/models/${prop.model}.glb`);

      // A figure with a clip and nothing playing it stands in its rest pose,
      // which for anything rigged in Mixamo is a T-pose — arms straight out,
      // in the middle of a classroom. Naming the clip is how a stage file
      // says "and let it move".
      if (prop.clip) el.setAttribute('animation-mixer', { clip: prop.clip, loop: 'repeat', timeScale: prop.clipSpeed ?? 1 });
      // Some rigged figures stand above their own origin once their clip
      // plays: placed at the floor's height, they hang in the air. `seat`
      // asks for the figure to be measured as it is posed and put down on
      // the height it was given (scene/seat-on-ground.js).
      if (prop.clip && prop.seat) el.setAttribute('seat-on-ground', '');

      // A land can have life of its own — ducks on the pond, whatever the lesson
      // is about. A kit that names nothing here behaves exactly as before.
      if (prop.clip && prop.wander) {
        el.setAttribute('animation-mixer', { clip: prop.clip, loop: 'repeat', timeScale: prop.clipSpeed ?? 1 });
        el.setAttribute('wander', prop.wander);
      }

      el.setAttribute('position', prop.position);
      el.setAttribute('rotation', prop.rotation ?? '0 0 0');
      el.setAttribute('scale', prop.scale ?? '1 1 1');
      // The boat the child sits in: it stays with them while the land goes
      // by, and its place is measured from their seat (behaviours/aboard.js).
      if (prop.aboard) el.setAttribute('aboard', '');
      // A prop the land's own life moves about (a duck, a child on the far
      // bank) is given a name, so whatever moves it can find it.
      if (prop.id) el.id = prop.id;
      el.classList.add('prop'); // never a highlight target
      this.#groundIt(el, stage, prop.castShadow, prop.contact);
      stageEl.appendChild(el);
    }
  }

  /**
   * Make an object sit on the ground. Two effects, and both are needed.
   *
   * **The cast shadow** is the sun's, and it lands beside the animal rather
   * than under it — a sun 48° up throws a shadow roughly a body-length away.
   * Geometrically correct, and on its own it reads as floating, because
   * nothing darkens the grass at the point of contact.
   *
   * **The contact patch** is that darkening: the skylight an animal's own body
   * blocks from reaching the ground directly beneath it. Real ambient occlusion
   * would compute it; one soft quad approximates it for nothing.
   *
   * Together they sit. Separately, neither does — which is what made removing
   * the patch when real shadows arrived look like a regression rather than an
   * upgrade.
   *
   * `shadows: false` in a kit drops the cast shadow and leans on the patch
   * alone. That is the route back inside the frame budget if a headset cannot
   * hold 72 fps with a shadow map.
   */
  #groundIt(el, stage, castShadow = true, contact = true) {
    const castShadows = stage.shadows !== false;

    // A prop beyond the shadow camera's box is submitted to the shadow pass
    // and then clipped out of it — all of the cost, none of the shadow. Trees
    // at the far fence are the obvious case, and they are also the heaviest
    // geometry in the scene.
    if (castShadows) el.setAttribute('shadowed', { cast: castShadow, receive: true });

    // Not everything is on the ground. A chart hangs on a wall and a fan hangs
    // from the ceiling; giving either a contact patch puts a dark ellipse in
    // mid-air at its own height, because the patch sits at the prop's origin.
    // `contact: false` in a stage file is how a prop says it is not standing
    // on anything.
    if (!contact) return;

    // Lighter when the sun is also casting, or the two darkenings stack into a
    // hole under every animal.
    // A land may say how dark its patches are and how high they lie (see
    // `shadow` in the stage kit): pale sand in full sun needs more than
    // grass does before the eye sees anything under an apple.
    el.setAttribute('contact-shadow', {
      opacity: stage.shadow?.contact ?? (castShadows ? 0.22 : 0.32),
      lift: stage.shadow?.contactLift ?? 0,
    });
  }

  /**
   * Put the viewer where the land says to start, facing where it says to look.
   *
   * Only when they did not walk in. A portal already decided where somebody
   * arriving through a door comes out, and it says so by leaving a mark on the
   * scene — moving them again would undo the door.
   *
   * Only for the teacher, too. The child in the headset is seated at the
   * origin and is never moved, because motion their body did not ask for is
   * what makes three-year-olds ill.
   *
   * The reason it exists: loading the playground put you at the origin facing
   * away from the building, so a land called "behind the school" had no school
   * in it. Where a land begins is a property of the land.
   */
  #standWhereTheLandSays(stage) {
    const { scene } = this.#elements;

    const walkedIn = scene.dataset.arrived === '1';
    delete scene.dataset.arrived;

    if (walkedIn || !stage.start || document.body.dataset.role !== 'teacher') return;

    const camera = scene.camera?.el;
    if (!camera) return;

    const [x, y, z] = String(stage.start.position ?? '0 1.2 0').split(' ').map(Number);
    camera.closest('[viewer-rig]')?.components['viewer-rig']?.moveTo(x, y, z);

    const yaw = THREE.MathUtils.degToRad(stage.start.facing ?? 0);
    camera.object3D.rotation.set(0, yaw, 0);

    // `look-controls` keeps its own yaw and writes it back over ours next
    // tick, so its objects have to be set as well.
    const look = camera.components['look-controls'];
    if (look) {
      look.yawObject.rotation.y = yaw;
      look.pitchObject.rotation.x = 0;
    }
  }

  #aimSun(stage) {
    const sun = document.querySelector('#sun');
    const fill = document.querySelector('#sun-sky');

    if (stage.sun && sun) {
      if (stage.sun.position) sun.setAttribute('position', stage.sun.position);
      if (stage.sun.color) sun.setAttribute('light', 'color', stage.sun.color);
      if (stage.sun.intensity) sun.setAttribute('light', 'intensity', stage.sun.intensity);
    }

    if (stage.light && fill) {
      if (stage.light.sky) fill.setAttribute('light', 'color', stage.light.sky);
      if (stage.light.ground) fill.setAttribute('light', 'groundColor', stage.light.ground);
      if (stage.light.intensity) fill.setAttribute('light', 'intensity', stage.light.intensity);
    }
  }

  /**
   * A chosen object introduces itself: its own sound, then its own sentence.
   *
   * Order matters for a three-year-old. The moo is what makes them look; the
   * sentence is what teaches. Playing them together loses both.
   */
  /**
   * @param {string} objectId
   * @param {boolean} walking  true if the animal is coming over
   */
  #speak(objectId, walking = false) {
    const object = this.#loaded?.lesson.objects.find((o) => o.id === objectId);
    if (!object) return;

    const { voice, sfx } = this.#elements;

    // Cancel whatever the last choice started, or a child tapping quickly ends
    // up with two animals talking over each other.
    clearTimeout(this.#narrationTimer);
    sfx.components?.sound?.stopSound();
    voice.components?.sound?.stopSound();

    // The sound is the answer to being called — it plays straight away, while
    // the animal is still walking.
    if (object.sound) this.#play(sfx, `assets/sfx/${object.sound}`);

    this.#awaiting = objectId;

    // A walking animal speaks when it gets here. A standing one — a cow whose
    // pack has no walk cycle — speaks after the sound, as before.
    //
    // The timer is a backstop either way: an animal that cannot reach the
    // child (blocked, or already close enough to not move) must not leave the
    // lesson silent.
    const wait = walking ? ARRIVAL_TIMEOUT_MS : SOUND_LEAD_MS;
    this.#narrationTimer = setTimeout(() => this.#narrate(objectId), wait);
  }

  /** Say the line, once. Whichever cue got here first wins. */
  #narrate(objectId) {
    if (this.#awaiting !== objectId) return;
    this.#awaiting = null;
    clearTimeout(this.#narrationTimer);

    const object = this.#loaded?.lesson.objects.find((o) => o.id === objectId);
    if (!object?.audio) return;

    const { voice } = this.#elements;
    console.log(`lesson ♪ narrating: ${objectId} (${this.#session.lang})`);
    this.#play(voice, `assets/audio/${this.#session.lang}/${object.audio}`);
  }

  #applyStep() {
    if (!this.#template || !this.#loaded) return;

    const { stage, voice } = this.#elements;
    const stepIndex = this.#session.step;

    // A call belongs to its own step. Next pressed in the middle of it, the
    // owl does not go on hooting over the duck.
    if (this.#calling) this.#elements.sfx?.components?.sound?.stopSound();
    this.#calling = false;

    this.#template.applyStep(stage, this.#loaded, stepIndex);

    const step = this.#loaded.lesson.steps[stepIndex];

    // A land with a life of its own keeps time with the lesson: a fish that
    // leaps four seconds into step 2 leaps then on every headset, because
    // every headset is told the step at the same moment. `at` is how far into
    // the lesson this step begins, in seconds, were every step to run its
    // full time.
    const at = this.#beginsAt(stepIndex);
    stage.emit('lesson-step', { index: stepIndex, at }, false);

    // A step may be somewhere else in the land. The child is walked there
    // first and told about it once they have arrived: a voice naming the
    // carrots while the carrots are still twenty metres off teaches nothing.
    const walk = this.#walkTo(stage, stepIndex);
    clearTimeout(this.#voiceTimer);

    if (!step?.audio) return; // teacher is reading `script` aloud instead

    // Language is a folder, never part of the filename, and it comes from the
    // session rather than the lesson — which is why adding a language never
    // reopens a lesson file.
    const say = () => this.#play(voice, `assets/audio/${this.#session.lang}/${step.audio}`);
    if (walk > 0) this.#voiceTimer = setTimeout(say, walk);
    else say();
  }

  /**
   * Stand the child where this step is (`stand` in the step, in the land's
   * own space), and say how long getting there takes, in milliseconds.
   *
   * A step that names no place is at the middle of the land, where every
   * lesson has always been, so a lesson that never says `stand` never moves,
   * and one that follows a farm walk starts from the middle again.
   *
   * The child WALKS only from one step to the next one, by the points that
   * step names in `via`, and back from a step to the one before it by the
   * same points the other way round. Any other move (three steps on, back to
   * the start) is a skip: nobody laid a path for it, so the view goes dark
   * and the child is there.
   */
  #walkTo(stage, stepIndex) {
    if (!stage.hasAttribute('travel')) stage.setAttribute('travel', '');
    const travel = stage.components?.travel;
    if (!travel) return 0;

    const { steps } = this.#loaded.lesson;
    const step = steps[stepIndex];
    const from = this.#stoodAt;
    this.#stoodAt = stepIndex;

    // A lesson that says `ride` carries the child in a boat, not on foot:
    // slower, far gentler, and without a stop between steps (see travel.js).
    // A ride only goes forwards. Back a step is a jump, in the dark: being
    // drawn backwards over water is the one move the ride must never make.
    const ride = this.#loaded.lesson.ride ?? null;

    if (from === null) return travel.go(step?.stand, { atOnce: true });
    if (stepIndex === from + 1) return travel.go(step?.stand, { via: step?.via ?? [], ride });
    if (stepIndex === from - 1 && !ride) return travel.go(step?.stand, { via: [...(steps[from]?.via ?? [])].reverse() });
    return travel.go(step?.stand, { jump: true });
  }

  /** `play`, unless the teacher has paused: then the clip waits for her. */
  #play(channel, src) {
    if (!this.#paused) return play(channel, src);
    this.#held.set(channel, src);
    if (!channel) return;
    delete channel.dataset.heldMidway; // a newer clip replaces the paused one
    // Written on the element too, so a check (or a person in the inspector)
    // can see the line is waiting for Resume, not lost.
    channel.dataset.held = src;
  }

  /** Transient actions that are not state, so they are never retained. */
  #onCommand({ cmd, level }) {
    const { scene, voice, sfx, music } = this.#elements;
    console.log(`lesson ✓ command: ${cmd}`);

    // Blackout is the "eyes on me" control, so it has to be absolute: both
    // sky colours to black, not a dark gradient the child can still read.
    if (cmd === 'blackout') scene.setAttribute('sky-environment', 'blackout', true);
    if (cmd === 'resume' && this.#skyColour) this.#paintSky(this.#skyColour);
    if (cmd === 'recentre') scene.emit('recentre');
    if (cmd === 'pause' && !this.#paused) {
      this.#paused = true;
      // A land with a life of its own holds still too (see lesson-seconds.js).
      this.#elements.stage?.emit('lesson-pause', { paused: true }, false);
      for (const channel of [voice, sfx, music]) {
        const sound = channel?.components?.sound;
        if (sound?.isPlaying) {
          sound.pauseSound();
          channel.dataset.heldMidway = '';
        }
      }
    }
    if (cmd === 'unpause' && this.#paused) {
      this.#paused = false;
      this.#elements.stage?.emit('lesson-pause', { paused: false }, false);
      for (const channel of [voice, sfx, music]) {
        if (!channel) continue;
        if (this.#held.has(channel)) play(channel, this.#held.get(channel));
        else if ('heldMidway' in channel.dataset) channel.components?.sound?.playSound();
        delete channel.dataset.heldMidway;
      }
      this.#held.clear();
      for (const channel of [voice, sfx, music]) if (channel) delete channel.dataset.held;
    }
    if (cmd === 'volume' && typeof level === 'number') {
      const volume = Math.max(0, Math.min(level, 1));
      for (const channel of [voice, sfx]) channel?.setAttribute('sound', 'volume', volume);
      this.#volume = volume;
      music?.setAttribute('sound', 'volume', this.#musicShare * volume);
    }
  }

  /**
   * @param {{hdri: string, intensity?: number}} sky
   *
   * A kit names a captured sky. Because that same image is the scene's light,
   * changing the sky changes the lighting — there is no second setting to keep
   * in step, and no way for the two to disagree.
   */
  #paintSky(sky) {
    // A land with no sky at all — see `sky-environment`'s `space`.
    if (!sky || sky.space) {
      this.#elements.scene.setAttribute('sky-environment', { space: true, blackout: false });
      return;
    }

    this.#elements.scene.setAttribute('sky-environment', {
      src: `assets/hdri/${sky.hdri}`,
      intensity: sky.intensity ?? 1,
      turn: sky.turn ?? 0,
      space: false,
      blackout: false,
    });
  }
}
