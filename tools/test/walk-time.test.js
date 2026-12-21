/**
 * How long a walk takes (app/src/behaviours/walk-time.js): the sums the app
 * holds a step's voice back by, and `content:timing` lengthens a step by.
 *
 * Run: node --test tools/test/*.test.js
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { DARK, EASE, PACE, TOO_FAR, along, walkMs, wayLength } from '../../app/src/behaviours/walk-time.js';

const near = (a, b, by = 1e-9) => Math.abs(a - b) <= by;

test('between two points the way is the straight line', () => {
  assert.ok(near(wayLength([[0, 0, 0], [3, 0, 4]]), 5));
  assert.ok(near(wayLength([[-1.5, 0, -2], [1.3, 0, -1.9]]), Math.hypot(2.8, 0.1)));
});

test('a way round by another point is longer than the straight line, and no longer than the two legs', () => {
  const round = wayLength([[0, 0, 0], [2, 0, 2], [4, 0, 0]]);
  assert.ok(round > 4 && round <= 2 * Math.hypot(2, 2) + 0.2, String(round));
});

test('a walk takes its length at walking pace, and the time to get going', () => {
  assert.ok(near(along(Infinity, 5).whole, 5 / PACE + EASE));
  assert.ok(near(walkMs('0 0 0', '3 0 4'), (5 / PACE + EASE) * 1000));
  // A step that names no place is at the middle of the land.
  assert.ok(near(walkMs('3 0 4', undefined), (5 / PACE + EASE) * 1000));
});

test('a very short walk never reaches the pace: it takes twice its length at pace', () => {
  assert.ok(near(walkMs('0 0 0', '0.5 0 0'), (2 * 0.5 / PACE) * 1000));
});

test('the same place is no walk', () => {
  assert.equal(walkMs('1 0 -2', '1 0 -2'), 0);
  assert.equal(walkMs(undefined, '0 0 0'), 0);
  assert.equal(walkMs(undefined, undefined), 0);
});

test('too far to walk is a jump in the dark, which takes the dark and the light again', () => {
  assert.equal(walkMs('0 0 0', `${TOO_FAR + 1} 0 0`), DARK * 2);
  assert.equal(walkMs('0 0 0', `${TOO_FAR + 1} 0 0`, [], { pace: 0.5 }), DARK * 2);
});

test('a ride holds nothing back: the voice speaks over it', () => {
  assert.equal(walkMs('0 0 0', '0 0 -8', [], { pace: 0.5, ease: 2.5 }), 0);
});

test('where the child is along a walk: from the start to the end, never back', () => {
  let before = 0;
  for (let s = 0; s <= 4; s += 0.05) {
    const { part } = along(s, 5);
    assert.ok(part >= before && part <= 1);
    before = part;
  }
  assert.equal(along(0, 5).part, 0);
  assert.equal(along(99, 5).part, 1);
});
