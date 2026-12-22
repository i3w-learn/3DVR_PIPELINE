/**
 * `stepsFor` keeps each step's fitted length on a rebuild, also in a lesson
 * that says one sentence many times.
 *
 * Run: node --test tools/test/*.test.js
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { stepsFor } from '../lib/board.js';

/** Translation tables that have every line: the test is about lengths, not words. */
const tables = { mr: new Proxy({}, { get: (_, en) => `mr ${en}` }), or: new Proxy({}, { get: (_, en) => `or ${en}` }) };
const say = (en) => ({ en, hi: `hi ${en}` });
const lesson = (...steps) => ({ steps: steps.map(([en, duration]) => ({ duration, script: { en } })) });

/** Build the sentences in `now` (each starting at 1000 ms) over the lesson `old`, and give the lengths. */
function rebuilt(old, now) {
  const { steps, add } = stepsFor('test', tables, old);
  for (const en of now) add(say(en), 1000);
  return steps.map((step) => step.duration);
}

const OLD = lesson(['Hello.', 5000], ['Ten.', 3500], ['Twenty.', 4000], ['Ten.', 6500], ['Twenty.', 8500], ['Bye.', 7000]);
const SAME = ['Hello.', 'Ten.', 'Twenty.', 'Ten.', 'Twenty.', 'Bye.'];

test('a plain rebuild keeps every length, repeated sentences too', () => {
  assert.deepEqual(rebuilt(OLD, SAME), [5000, 3500, 4000, 6500, 8500, 7000]);
});

test('a length is never made shorter than the tool asks for', () => {
  const { steps, add } = stepsFor('test', tables, OLD);
  add(say('Hello.'), 9000);
  assert.equal(steps[0].duration, 9000);
});

test('a new step in front: each sentence keeps its lengths in the order it is said', () => {
  assert.deepEqual(rebuilt(OLD, ['Welcome.', ...SAME]), [1000, 5000, 3500, 4000, 6500, 8500, 7000]);
});

test('a step taken out of the middle: what is left of a sentence keeps its lengths from the first one on', () => {
  // Nothing says which "Twenty." went, so the one that is left gets the first one's length; `content:timing` only ever lengthens it.
  assert.deepEqual(rebuilt(OLD, ['Hello.', 'Ten.', 'Ten.', 'Twenty.', 'Bye.']), [5000, 3500, 6500, 4000, 7000]);
});

test('a sentence said more often than before starts from the tool\'s length', () => {
  assert.deepEqual(rebuilt(OLD, [...SAME, 'Ten.']), [5000, 3500, 4000, 6500, 8500, 7000, 1000]);
});

test('a lesson built for the first time has only the tool\'s lengths', () => {
  assert.deepEqual(rebuilt(null, SAME), [1000, 1000, 1000, 1000, 1000, 1000]);
});
