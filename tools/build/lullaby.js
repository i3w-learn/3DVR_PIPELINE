/**
 * Record a lesson's voice as a lullaby: soft, slow and dreamy.
 *
 *   node tools/build/lullaby.js eng-nur-rhyme-twinkle            all four languages
 *   node tools/build/lullaby.js eng-nur-rhyme-twinkle en hi      only these
 *   node tools/build/lullaby.js eng-nur-rhyme-twinkle --stretch-only en
 *
 * Two steps for each language:
 *   1. Parler records every line of the lesson with a soft, gentle, sing-song
 *      description (LULLABY below) in the usual woman's voice.
 *   2. Parler will not speak slower than about 2.5 s for "Twinkle, twinkle,
 *      little star" whatever it is told, so each clip is then stretched to
 *      TEMPO of its speed (the pitch stays the same) with a soft echo, as if
 *      sung in a quiet room.
 *
 * Then run `npm run content:timing` so each step lasts as long as its clip.
 *
 * Twinkle Twinkle's sung lines are NOT made here any more: they are a real
 * singer's recording, cut in by tools/build/twinkleclips.py. Running this on
 * that lesson would speak over them — run twinkleclips.py again afterwards.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(import.meta.dirname, '../..');
const VOICES = { en: 'Mary', hi: 'Divya', mr: 'Sunita', or: 'Debjani' };
const TEMPO = 0.7;
const LULLABY = (voice) =>
  `${voice} speaks in a very soft, gentle voice at a very slow pace, with a low pitch and an expressive, ` +
  'sing-song delivery. The recording is very clear and of very high quality with no background noise.';

const args = process.argv.slice(2);
const stretchOnly = args.includes('--stretch-only');
const [lesson, ...rest] = args.filter((a) => a !== '--stretch-only');
const langs = rest.length ? rest : Object.keys(VOICES);
if (!lesson) {
  console.error('usage: node tools/build/lullaby.js <lesson-id> [en hi mr or] [--stretch-only]');
  process.exit(1);
}

for (const lang of langs) {
  if (!stretchOnly) {
    execFileSync('node', ['tools/build/narration.js', lang, '--provider', 'parler', '--force', '--only', lesson], {
      cwd: ROOT, stdio: 'inherit', env: { ...process.env, PARLER_CAPTION: LULLABY(VOICES[lang]), PARLER_BATCH: '1' },
    });
  }
  const dir = path.join(ROOT, 'app/assets/audio', lang);
  const clips = (await fs.readdir(dir)).filter((f) => f.startsWith(`${lesson}-`) && f.endsWith('.mp3'));
  for (const clip of clips) {
    const file = path.join(dir, clip);
    const tmp = path.join(os.tmpdir(), `lullaby-${lang}-${clip}`);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', file,
      '-af', `atempo=${TEMPO},aecho=0.8:0.6:70|140:0.18|0.08,lowpass=f=7000`, '-b:a', '96k', tmp]);
    await fs.copyFile(tmp, file);
    await fs.rm(tmp);
  }
  console.log(`${lang}: ${clips.length} clip(s) made into a lullaby`);
}
