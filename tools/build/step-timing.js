#!/usr/bin/env node
/**
 * Make every step last as long as its sentence.
 *
 * A step's `duration` was written by guessing how long the line takes to say.
 * Once the line is recorded the guess can be checked — and it has to be,
 * because the same sentence runs a third longer in Marathi than in English,
 * and a step that ends early cuts the narration off mid-word.
 *
 * For each narrated step this finds the longest clip across every language
 * that has one, and raises the step's duration to clip + a breath. It never
 * shortens a step: a pause the author chose is left alone.
 *
 * A step the child walks to (`stand`, see app/src/behaviours/travel.js) has
 * to last longer still. Its voice does not begin until the child has got
 * there, but the step's time is counted from the moment the step begins. So
 * such a step lasts walk + clip + a breath. The walk is timed by the app's
 * own sums (app/src/behaviours/walk-time.js), for the lesson played in
 * order, one step after another.
 *
 * Run by `npm run content:timing`, after narration is built. Add `--dry` to
 * be told what it would lengthen, and by how much, with nothing written.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { walkMs } from '../../app/src/behaviours/walk-time.js';
import { findLessons } from '../lib/lessons.js';
import { AUDIO_DIR, LESSONS_DIR } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const run = promisify(execFile);

/** Room after the last word, so a step never ends on the final syllable. */
const BREATH_MS = 1200;

/**
 * The two ways a lesson's file is laid out: plainly, or with each place of a
 * living thing's path on one line (tools/lib/score.js). A lesson is written
 * back the way it was found, so that only the lengths change in its file.
 */
const LAYOUTS = [(lesson) => `${JSON.stringify(lesson, null, 2)}\n`, lessonText];

const languages = (await fs.readdir(AUDIO_DIR, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
const lengths = new Map();

async function clipMs(file) {
  if (lengths.has(file)) return lengths.get(file);

  let longest = 0;
  for (const lang of languages) {
    const clip = path.join(AUDIO_DIR, lang, file);
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', clip]).catch(() => ({ stdout: '' }));
    longest = Math.max(longest, Math.round(Number(stdout) * 1000) || 0);
  }

  lengths.set(file, longest);
  return longest;
}

const dry = process.argv.includes('--dry');
let raised = 0;

for (const { id, file } of await findLessons()) {
  const target = path.join(LESSONS_DIR, file);
  const text = await fs.readFile(target, 'utf8');
  const lesson = JSON.parse(text);
  const layout = LAYOUTS.find((write) => write(lesson) === text) ?? LAYOUTS[0];
  let changed = false;
  let before = null;

  for (const step of lesson.steps ?? []) {
    const from = before;
    before = step;
    if (!step.audio || typeof step.duration !== 'number') continue;

    // The first step is where the lesson opens: nobody walks to it.
    const walk = from ? Math.round(walkMs(from.stand, step.stand, step.via ?? [], lesson.ride ?? null)) : 0;
    const needed = Math.ceil((walk + (await clipMs(step.audio)) + BREATH_MS) / 500) * 500;
    if (needed > step.duration) {
      if (dry) console.log(`${id}  ${step.audio}  ${step.duration} -> ${needed}${walk ? `  (walk ${walk} ms)` : ''}`);
      step.duration = needed; changed = true; raised += 1;
    }
  }

  if (changed && !dry) await fs.writeFile(target, layout(lesson), 'utf8');
}

if (dry) console.log(raised ? `${raised} step(s) would be lengthened. Nothing was written.` : 'Every step already outlasts its walk and its narration.');
else console.log(raised ? `${raised} step(s) lengthened to fit their walk and their narration.` : 'Every step already outlasts its walk and its narration.');
