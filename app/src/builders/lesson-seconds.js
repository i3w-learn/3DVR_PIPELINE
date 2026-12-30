/**
 * How many seconds into the lesson the class is — the same answer on every
 * headset.
 *
 * Anything in a land that happens "now and then" has a problem in a classroom:
 * thirty headsets, each started at a slightly different moment, each with its
 * own idea of "now". A shooting star that crosses one child's sky and nobody
 * else's is a child saying "look!" to a class that cannot see it.
 *
 * The one thing every headset is told at the same moment is the step. So time
 * is counted from there: `lesson-sync` says, as each step begins, how far into
 * the lesson that step starts (`lesson-step`, with `at` in seconds), and from
 * then on each headset counts forward by itself. Two headsets given the same
 * step at the same moment agree to within the time the message took to cross
 * the room, which is a few hundredths of a second.
 *
 * Whatever reads this must be a pure sum of the number it gets back: "the
 * meteor of second 54 starts here and goes there". Then every headset draws
 * the same thing with no messages about meteors at all.
 *
 * The teacher's Pause stops this clock and Resume lets it go on from where it
 * stopped (`lesson-pause`, also from `lesson-sync`), so a land that runs on it
 * holds still with the voice.
 *
 * What it cannot do: a headset that joins in the middle of a step counts from
 * when it joined, and is out by that much until the next step begins.
 *
 * Registers nothing; builders import it.
 */

/** Lesson seconds at the moment the current step began, and when that was here. */
let stepAt = 0;
let stepBegan = performance.now();

/** Which step the class is on, counted from 1 as a person would count them. */
let stepNow = 1;

/**
 * While the teacher has the lesson paused: how many seconds into the step it
 * was when she paused it. The clock stands at that until she lets it go, and
 * then carries on from there, so whatever reads it stops where it is and
 * starts again from the same place. Every headset is told of the pause at
 * the same moment, as it is told the step. Not paused, this is null.
 */
let heldAt = null;

/**
 * A lesson that gets ready in the dark (get-ready.js) is drawn there before
 * its step begins. `lesson-wait` says which step that will be, and the clock
 * stands at that step's first moment until the step itself comes. Only
 * lessons that ask to get ready are ever sent one.
 */
let waiting = false;

/**
 * The stage element outlives every lesson (see index.html), so one listener,
 * set when this file is first loaded, hears every step of every lesson.
 */
const stage = document.querySelector('#stage');
stage?.addEventListener('lesson-step', (event) => {
  stepAt = Number(event.detail?.at) || 0;
  stepNow = (Number(event.detail?.index) || 0) + 1;
  stepBegan = performance.now();
  waiting = false;
  // A step begun while paused waits at its own beginning.
  if (heldAt !== null) heldAt = 0;
});
stage?.addEventListener('lesson-wait', (event) => {
  // Stopped in the dark: the step never came.
  if (event.detail?.over) { waiting = false; return; }
  stepAt = Number(event.detail?.at) || 0;
  stepNow = (Number(event.detail?.index) || 0) + 1;
  waiting = true;
});
stage?.addEventListener('lesson-pause', (event) => {
  const paused = Boolean(event.detail?.paused);
  if (paused && heldAt === null) heldAt = (performance.now() - stepBegan) / 1000;
  if (!paused && heldAt !== null) {
    stepBegan = performance.now() - heldAt * 1000;
    heldAt = null;
  }
});

export function lessonSeconds() {
  return stepAt + stepSeconds();
}

/**
 * How many seconds into the step the class is. For something that should be
 * arranged the same way each time its step comes round, however long the
 * steps between took: the planets of the overview, which the lesson opens on
 * and comes back to at its end.
 */
export function stepSeconds() {
  return waiting ? 0 : heldAt ?? (performance.now() - stepBegan) / 1000;
}

/**
 * Which step the class is on: 1 for the first. For a thing that is set out
 * differently on one step than on another.
 */
export function stepNumber() {
  return stepNow;
}

/**
 * A whole number scrambled into another, the same way every time.
 *
 * `seeded` (random.js) is fine for scattering one forest from one seed. Fed
 * the seeds 1, 2, 3… its first numbers come out in step with each other, and
 * the tenth meteor would start a hair to the right of the ninth. Scrambling
 * the seed first breaks that.
 */
export function scramble(n) {
  let x = (n | 0) + 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}
