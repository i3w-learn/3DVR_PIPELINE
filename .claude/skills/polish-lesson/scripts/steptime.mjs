#!/usr/bin/env node
/**
 * steptime.mjs : the sums of tools/build/step-timing.js --dry, for ONE lesson (or a few).
 *
 * Run from the root of the worktree whose lesson you changed:
 *   node "$KIT/scripts/steptime.mjs" <lesson id> [<lesson id> ...]
 *
 * The full `node tools/build/step-timing.js --dry` reads every clip of every lesson (thousands of
 * ffprobe runs, several minutes). When twenty agents run it at once the machine crawls. In a batch
 * each agent runs THIS for its own lesson, and whoever runs the batch runs the full check once on
 * the joined copy. It writes nothing. Exit code 1 if a step is too short.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = process.cwd();
const ids = process.argv.slice(2);
if (!ids.length) { console.error('usage: steptime.mjs <lesson id> [...]   (run from the worktree root)'); process.exit(2); }

const { walkMs } = await import(pathToFileURL(path.join(root, 'app/src/behaviours/walk-time.js')).href);
const AUDIO = path.join(root, 'app/assets/audio');
const BREATH_MS = 1200;
const languages = (await fs.readdir(AUDIO, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
const index = JSON.parse(await fs.readFile(path.join(root, 'app/lessons/index.json'), 'utf8'));

async function clipMs(file) {
  let longest = 0;
  for (const lang of languages) {
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO, lang, file)]).catch(() => ({ stdout: '' }));
    longest = Math.max(longest, Math.round(Number(stdout) * 1000) || 0);
  }
  return longest;
}

let short = 0;
for (const id of ids) {
  const file = (index.lessons ?? index)[id] ?? `${id}.json`;
  const lesson = JSON.parse(await fs.readFile(path.join(root, 'app/lessons', file), 'utf8'));
  let before = null; let n = 0; let spare = Infinity;
  for (const step of lesson.steps ?? []) {
    const from = before; before = step; n += 1;
    if (!step.audio || typeof step.duration !== 'number') continue;
    const walk = from ? Math.round(walkMs(from.stand, step.stand, step.via ?? [], lesson.ride ?? null)) : 0;
    const needed = Math.ceil((walk + (await clipMs(step.audio)) + BREATH_MS) / 500) * 500;
    spare = Math.min(spare, step.duration - needed);
    if (needed > step.duration) { short += 1; console.log(`${id}  step ${n}  ${step.audio}  ${step.duration} -> ${needed}${walk ? `  (walk ${walk} ms)` : ''}`); }
  }
  console.log(`${id}: ${n} steps read, least spare time ${spare === Infinity ? 'n/a' : spare + ' ms'}`);
}
console.log(short ? `${short} step(s) are too short for their walk and narration.` : 'Every step of these lessons outlasts its walk and its narration.');
process.exit(short ? 1 : 0);
