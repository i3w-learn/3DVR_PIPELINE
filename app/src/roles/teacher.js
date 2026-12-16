/**
 * The teacher role.
 *
 * Owns the one clock in the room and is the only client that publishes state.
 * It also renders the lesson itself, flat, on the tablet — the same scene
 * graph the children are standing inside, drawn to a rectangle instead of to
 * two eye buffers. No video is streamed anywhere; the tablet simply draws it
 * too.
 */

import { LessonSync } from '../lesson-sync.js';
import { Clock } from '../core/clock.js';
import { loadLesson } from '../core/lesson-loader.js';
import { Session } from '../core/session.js';
import { TOPIC } from '../core/transport.js';
import { ControlBar } from '../ui/control-bar.js';
import { StatusStrip } from '../ui/status-strip.js';

/** The lesson that is the menu of lands. */
const LOBBY = 'lobby';

function showError(error) {
  document.querySelector('#error').textContent = error.message;
}

/**
 * The way back to the lobby from inside a land: a small card low on the
 * child's left, on the rig so it stays put while the teacher walks. Looking
 * at it fuses, exactly like looking at a land in the lobby.
 *
 * Only in VR. On a flat screen the control bar has a Lands button and the
 * card is a yellow tag sitting on the grass; in a headset there is no bar,
 * and the card is the only door.
 */
function homeTile(elements) {
  let tile = document.querySelector('#home-tile');
  if (tile) return tile;
  tile = document.createElement('a-entity');
  tile.setAttribute('id', 'home-tile');
  tile.setAttribute('position', '-0.85 -0.5 -1.0');
  tile.setAttribute('rotation', '22 28 0');
  const face = document.createElement('a-entity');
  face.classList.add('clickable');
  face.setAttribute('glyph', { char: 'Lands', height: 0.09, card: '#ffe14d' });
  face.addEventListener('click', () => elements.scene.emit('land-pick', { lesson: LOBBY }, false));
  tile.appendChild(face);
  document.querySelector('#rig').appendChild(tile);
  elements.scene.addEventListener('enter-vr', () => tile.setAttribute('visible', tile.dataset.away === 'true'));
  elements.scene.addEventListener('exit-vr', () => tile.setAttribute('visible', false));
  return tile;
}

/** Remember whether we are away from the lobby; show the tile only in VR. */
function setHomeTile(elements, away) {
  const tile = homeTile(elements);
  tile.dataset.away = String(away);
  tile.setAttribute('visible', away && elements.scene.is('vr-mode'));
}

/**
 * Keep the tablet's screen on.
 *
 * The one clock in the room lives in this page, and a page on a screen that
 * has gone dark is paused: the lesson would stop advancing the moment the
 * tablet dozed off on the table. The browser gives a page a way to ask for
 * the screen to stay awake; it lets go whenever the page is hidden, so it is
 * asked for again each time the page comes back.
 */
function keepScreenAwake() {
  const ask = async () => {
    if (document.visibilityState !== 'visible' || !navigator.wakeLock) return;
    try {
      await navigator.wakeLock.request('screen');
    } catch {
      // A browser that will not: nothing more to do, the teacher is told in
      // the docs to keep the tablet awake.
    }
  };
  document.addEventListener('visibilitychange', ask);
  ask();
}

/**
 * @param {object} deps
 * @param {boolean} [deps.hold] wait for `play()` before starting. The
 *   teacher app (class.html) asks for this: it loads the lesson, shows it as
 *   ready, and starts every headset together when the teacher taps Play.
 *   Without it the lesson starts at once, as it does for a reviewer.
 */
export async function startTeacher({ transport, session, elements, controlsRoot, lessonId, hold = false }) {
  keepScreenAwake();
  // Two sessions, deliberately.
  //
  // `session` is the publisher: it owns the sequence number and decides where
  // the class goes. The renderer below gets its own, because on the tablet the
  // scene is a SUBSCRIBER like any headset — it learns where the class is by
  // receiving the message, not by having sent it.
  //
  // Sharing one object here looks tidier and silently breaks: the publisher
  // increments seq, then its own subscriber sees a message whose seq is not
  // greater than what it already holds, discards it as a straggler, and the
  // scene never builds.
  const renderSession = new Session({ lang: session.lang });

  // The teacher renders the lesson the same way a headset does. Same sync, same
  // template, same models — only the role differs.
  const sync = new LessonSync({ transport, session: renderSession, elements });
  sync.start();

  let { lesson } = await loadLesson(lessonId);

  let paused = false;
  let blackedOut = false;
  let entering = false;
  // Held: nothing has been published yet, and every headset is still on its
  // waiting screen. Over: the lesson finished or was stopped, and the
  // headsets have been sent back to waiting.
  let started = !hold;
  let over = false;
  const clock = new Clock(() => {
    console.log('teacher · step time is up, moving on');
    next();
  });

  const bar = new ControlBar(controlsRoot, {
    onBack: () => go(session.step - 1),
    onNext: () => next(),
    onPause: () => togglePause(),
    onBlackout: () => toggleBlackout(),
    onLands: () => enter(LOBBY).catch(showError),
  });

  // Who is in the room. Heartbeats come from every headset once a second;
  // the meeting point adds a word when one has gone.
  const strip = new StatusStrip(controlsRoot.querySelector('#headsets'));
  transport.subscribe(TOPIC.statusWildcard, (beat) => strip.beat(beat));
  transport.subscribe(TOPIC.willWildcard, ({ id }) => strip.gone(id));

  /** Publish where the class now is, then start that step's countdown. */
  function go(stepIndex) {
    const clamped = Math.max(0, Math.min(stepIndex, lesson.steps.length - 1));
    const message = { ...session.advance(clamped), lesson: lesson.id };

    // Retained, so a headset that reboots mid-lesson is handed the current
    // step the moment it subscribes.
    transport.publish(TOPIC.state, message, { retain: true, qos: 1 });

    render();

    // A teacher who paused stays paused across a manual Back or Next; the
    // countdown should not restart itself underneath them.
    if (paused) clock.hold(lesson.steps[clamped].duration);
    else clock.start(lesson.steps[clamped].duration);
  }

  function next() {
    const last = session.step >= lesson.steps.length - 1;
    if (!last) return go(session.step + 1);

    // A lesson may be one sitting of something longer — the alphabet is five.
    // Its last step then hands the class on to the next sitting instead of
    // leaving it standing on E with twenty-one letters still to come.
    clock.stop();
    // In the teacher app a sitting is a whole lesson: it ends here, the
    // children rest, and the next sitting is picked like any other lesson.
    if (hold) return stop();
    if (lesson.next) enter(lesson.next).catch(showError);
  }

  /** Start every headset together, or carry on after a pause. */
  function play() {
    if (over) return;
    if (!started) {
      started = true;
      // A class that was stopped with the lights out gets its sky back.
      transport.publish(TOPIC.command, { cmd: 'resume' });
      go(0);
      return;
    }
    if (paused) togglePause();
  }

  function pause() {
    if (started && !over && !paused) togglePause();
  }

  /**
   * End the lesson for everyone, now.
   *
   * State is always the whole picture, so stopping is a state too: "the
   * class is nowhere". It is retained like any other, which is what keeps a
   * headset that joins afterwards on its waiting screen instead of handing
   * it the last step of a lesson that is over.
   */
  function stop() {
    if (over) return;
    over = true;
    clock.stop();
    session.lesson = null;
    transport.publish(TOPIC.state, session.advance(0), { retain: true, qos: 1 });
    console.log('teacher ✓ stopped for everyone');
  }

  /** When each step begins, in milliseconds from the start of the lesson. */
  function starts() {
    let at = 0;
    return lesson.steps.map((step) => {
      const begins = at;
      at += step.duration;
      return begins;
    });
  }

  function position() {
    if (!started || over) return 0;
    return starts()[session.step] + clock.elapsed;
  }

  /**
   * Jump back or forward by about `deltaMs`.
   *
   * A lesson is made of steps, each with its own narration, and a step can
   * only be played from its beginning. So a jump lands on the start of the
   * step that holds the moment asked for, and a jump forward always leaves
   * the step the class is on.
   */
  function seek(deltaMs) {
    if (!started || over) return;
    const begins = starts();
    const target = Math.max(0, position() + deltaMs);
    let index = begins.findLastIndex((begin) => begin <= target);
    if (deltaMs > 0 && index <= session.step) index = session.step + 1;
    if (index >= lesson.steps.length) return next();
    go(index);
  }

  /** How loud every headset is, from 0 to 1. */
  function setVolume(level) {
    transport.publish(TOPIC.command, { cmd: 'volume', level });
  }

  /** Where the lesson is, for the teacher app's own screen. */
  function info() {
    return {
      lesson: lesson.id,
      total: lesson.steps.reduce((sum, step) => sum + step.duration, 0),
      position: position(),
      started,
      paused,
      over,
    };
  }

  function togglePause() {
    paused = !paused;
    if (paused) clock.pause();
    else clock.resume();
    // The headsets hold their sound too, not just the teacher's clock:
    // without this a paused class still heard the narrator finish.
    transport.publish(TOPIC.command, { cmd: paused ? 'pause' : 'unpause' });
    bar.setPaused(paused);
  }

  /**
   * "Eyes on me", and back again.
   *
   * One button, two commands. Blackout turns every headset's sky to black
   * where it stands; the second tap sends `resume`, which lets the sky back
   * without rebuilding anything. Moving to another step does not undo a
   * blackout on its own — the teacher said eyes on me, and only the teacher
   * says otherwise.
   */
  function toggleBlackout() {
    blackedOut = !blackedOut;
    transport.publish(TOPIC.command, { cmd: blackedOut ? 'blackout' : 'resume' });
    bar.setBlackout(blackedOut);
  }

  function render() {
    bar.update({
      script: lesson.steps[session.step]?.script,
      lang: session.lang,
      step: session.step,
      total: lesson.steps.length,
    });
  }

  /**
   * Move the class into another land.
   *
   * The teacher walked through a door. Everything else follows from the state
   * message already being "everybody is now on this step of this lesson" — a
   * different lesson id in the same message is a different land, and every
   * headset rebuilds without a word of new protocol.
   */
  async function enter(nextLessonId, review = false) {
    // One door at a time. A second tap on Next while the next sitting was
    // still being fetched walked through the door twice: the class arrived,
    // moved on a step or two, and was put back at the start.
    if (entering || nextLessonId === lesson.id) return;

    // Loaded before anything is published. Publishing first and failing to
    // load would leave the class staring at a lesson that does not exist.
    let loaded;
    entering = true;
    try {
      loaded = await loadLesson(nextLessonId, { review });
    } finally {
      entering = false;
    }

    lesson = loaded.lesson;
    session.lesson = lesson.id;
    console.log(`teacher ✓ entered: ${lesson.id}`);

    // The way home is not shown while you are home.
    setHomeTile(elements, lesson.id !== LOBBY);

    // The URL is deliberately left alone.
    //
    // It was briefly rewritten as you walked, so that a refresh put you back
    // where you were standing. That is wrong for a classroom: refresh is how a
    // teacher starts over, and starting over means the front of the school,
    // not the middle of a corridor she happened to be in. The lesson in the
    // address bar is where the session BEGINS, and walking through a door does
    // not change where it begins.
    go(0);
  }

  // A portal is a spot on the floor; only the teacher's camera can reach one,
  // because only she walks.
  elements.scene.addEventListener('portal-enter', (event) => {
    enter(event.detail.to).catch(showError);
  });

  // A card in the lobby, or the small home tile inside a land. Same door as a
  // portal: the class goes where the teacher's finger went.
  elements.scene.addEventListener('land-pick', (event) => {
    enter(event.detail.lesson, event.detail.review === true).catch(showError);
  });

  setHomeTile(elements, lesson.id !== LOBBY);

  session.lesson = lesson.id;
  if (!hold) go(0);

  return { sync, next, go, togglePause, enter, play, pause, stop, seek, setVolume, info };
}
