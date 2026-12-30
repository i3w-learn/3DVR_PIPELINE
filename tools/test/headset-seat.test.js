/**
 * The seats of app/src/core/headset-seat.js.
 *
 * That table moves a child's seat in a headset, so it is kept on a short lead:
 *
 *  1. Only a lesson of the "New lessons from the Excel sheet" page may be in it. The lessons of the
 *     lands were accepted as they are and sit where they always sat.
 *  2. A seat is a small step back, never a walk: more than 1.2 m and the taught thing is too small.
 *  3. A lesson that is not listed is not moved at all.
 *
 * Run: node --test tools/test/*.test.js
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

import { LESSONS_DIR } from '../lib/paths.js';
import { HEADSET_BACK, headsetBack } from '../../app/src/core/headset-seat.js';

const lands = JSON.parse(fs.readFileSync(path.join(LESSONS_DIR, '..', 'lands.json'), 'utf8')).lands;
const excel = new Set(lands.filter((land) => land.batch === 'excel').map((land) => land.lesson));
// The one lesson of that page whose card is not marked: it stands in the "sounds" row of the page.
excel.add('eng-nur-sounds-around-me');
const index = JSON.parse(fs.readFileSync(path.join(LESSONS_DIR, 'index.json'), 'utf8')).lessons;

test('only lessons of the Excel page have a seat of their own', () => {
  for (const id of Object.keys(HEADSET_BACK)) {
    assert.ok(index[id], `${id} is not a lesson`);
    assert.ok(excel.has(id), `${id} is not a lesson of the Excel page: it must sit where it always sat`);
  }
});

test('a seat is a small step back', () => {
  for (const [id, back] of Object.entries(HEADSET_BACK)) {
    assert.ok(Number.isFinite(back) && back > 0 && back <= 1.2, `${id}: ${back} m is not a small step back`);
  }
});

test('a lesson that is not listed is not moved', () => {
  for (const id of Object.keys(index)) if (!(id in HEADSET_BACK)) assert.equal(headsetBack(id), 0);
  assert.equal(headsetBack('no-such-lesson'), 0);
});
