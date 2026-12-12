#!/usr/bin/env node
/**
 * Carry a recorded sentence over to its new clip name.
 *
 *   node tools/build/carry-clips.js                 every language, against origin/main
 *   node tools/build/carry-clips.js --only eng-lkg  only lessons whose name starts so
 *   node tools/build/carry-clips.js --from HEAD     take the old clips from another commit
 *   node tools/build/carry-clips.js --dry           say what would be carried, change nothing
 *
 * A clip is named after its step (math-lkg-full-empty-s02.mp3). When a lesson
 * is rebuilt with "Hello kids!" in front, every old sentence moves down one
 * step, and the voice tool would record all of them again although not a word
 * has changed. This tool looks at each line that has no up-to-date clip, and
 * if the same spoken sentence was recorded before in that language it copies
 * that recording to the new name and writes it in the record
 * (raw/audio/<lang>.json), so only sentences that are really new are left for
 * tools/build/narration.js.
 *
 * The old recordings are read out of git (the commit given by --from) and not
 * from the working folder: in the folder, step 2's old file is overwritten by
 * step 1's sentence in the same pass, and the order would matter.
 *
 * A sentence recorded in the same lesson is preferred to the same sentence
 * from another lesson, so a lesson keeps its own takes.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { findLessons } from '../lib/lessons.js';
import { AUDIO_DIR, LESSONS_DIR, RAW_DIR, ROOT, relative } from '../lib/paths.js';
import { spoken } from '../lib/tts/spoken.js';

const run = promisify(execFile);
const LANGS = ['en', 'hi', 'mr', 'or'];

const flags = process.argv.slice(2);
const flagValue = (name) => (flags.includes(name) ? flags[flags.indexOf(name) + 1] : null);
const from = flagValue('--from') ?? 'origin/main';
const only = flagValue('--only');
const dry = flags.includes('--dry');

/** A file as it was in the old commit, or null if it was not there. */
const old = (file, encoding) =>
  run('git', ['show', `${from}:${relative(file)}`], { cwd: ROOT, encoding, maxBuffer: 64 * 1024 * 1024 })
    .then((out) => out.stdout)
    .catch(() => null);

/** The lesson a clip belongs to: its name without the step number. */
const lessonOf = (file) => file.replace(/-s\d+\.mp3$/, '');

const exists = (file) => fs.access(file).then(() => true).catch(() => false);
const sortKeys = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));

/** Every clip the lessons name today, with the words it should say (as tools/build/narration.js collects them). */
async function linesFor(lang) {
  const lines = new Map();
  const add = (audio, text) => {
    if (audio && text) lines.set(audio, text);
  };
  for (const { file } of await findLessons()) {
    const lesson = JSON.parse(await fs.readFile(path.join(LESSONS_DIR, file), 'utf8'));
    lesson.steps?.forEach((step) => add(step.audio, step.script?.[lang]));
    lesson.objects?.forEach((o) => add(o.audio, o.script?.[lang]));
  }
  return lines;
}

let total = 0;
for (const lang of LANGS) {
  const manifestFile = path.join(RAW_DIR, 'audio', `${lang}.json`);
  const manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8').catch(() => '{}'));
  const before = JSON.parse((await old(manifestFile, 'utf8')) ?? '{}');

  // Every sentence recorded before, and the clips that hold it.
  const recorded = new Map();
  for (const [file, entry] of Object.entries(before)) {
    if (!entry?.spoken) continue;
    if (!recorded.has(entry.spoken)) recorded.set(entry.spoken, []);
    recorded.get(entry.spoken).push(file);
  }

  let carried = 0;
  let left = 0;
  for (const [file, text] of await linesFor(lang)) {
    if (only && !file.startsWith(only)) continue;
    const target = path.join(AUDIO_DIR, lang, file);
    const say = spoken(text, lang);
    if ((await exists(target)) && manifest[file]?.spoken === say.text) continue;

    const takes = recorded.get(say.text) ?? [];
    const source = takes.find((take) => lessonOf(take) === lessonOf(file)) ?? takes[0];
    const bytes = source ? await old(path.join(AUDIO_DIR, lang, source), 'buffer') : null;
    if (!bytes?.length) {
      left++;
      continue;
    }

    carried++;
    if (dry) {
      console.log(`  ${lang}  ${source} → ${file}`);
      continue;
    }
    await fs.writeFile(target, bytes);
    manifest[file] = { written: text, spoken: say.text, provider: before[source].provider };
  }

  if (carried && !dry) await fs.writeFile(manifestFile, `${JSON.stringify(sortKeys(manifest), null, 2)}\n`, 'utf8');
  console.log(`${lang}: ${carried} clip(s) carried over, ${left} still to record.`);
  total += carried;
}

console.log(dry ? `\n${total} clip(s) would be carried over from ${from}.` : `\n${total} clip(s) carried over from ${from}. Run content:library, then record what is left.`);
