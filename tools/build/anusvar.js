#!/usr/bin/env node
/**
 * Lays out "अनुस्वार और चंद्रबिंदु" as one evening on the roof of a house in a desert town, and writes its place.
 *
 *   node tools/build/anusvar.js     writes app/stages/munder.json and app/lessons/hin-ukg-anusvar-chandrabindu.json
 *
 * A pearl of light lives in a small clay lamp; the thin crescent carries a pearl of its own. Every word stands first without its mark, and the thing it names sleeps, grey. At "see
 * the dot on top" the pearl goes in one calm bow and settles over its letter: the word lights, the thing wakes and does what it does. Gold turns to night over the fifteen steps.
 *
 * When each word is spoken, in each of the four languages, stands in tools/build/anusvar-times.json. What is said and its recordings are the lesson's own: they are read out of
 * the lesson file as it stands and written back (checked below). No step is shorter than it was. The solid words come from tools/build/munder-shabd.js, the play is
 * app/src/builders/munder.js with its helpers. (The page before this one was app/stages/binduman.json with app/src/builders/anusvarnatak.js; those files are kept.)
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'hin-ukg-anusvar-chandrabindu', STAGE = 'munder', LANGS = ['en', 'hi', 'mr', 'or'], r1 = (v) => Math.ceil(v * 10 - 1e-6) / 10;
const w = (word, bare, roman, means, mark, thing) => ({ word, bare, roman, means, mark, thing });
/** The ten words in the order of the steps; `bare`: the same without its mark. */
const DOTS = [w('अंगूर', 'अगूर', 'Angoor', 'grapes', 'dot', 'angoor'), w('पतंग', 'पतग', 'Patang', 'a kite', 'dot', 'patang'), w('बंदर', 'बदर', 'Bandar', 'a monkey', 'dot', 'bandar'), w('शंख', 'शख', 'Shankh', 'a conch shell', 'dot', 'shankh'), w('पंखा', 'पखा', 'Pankha', 'a fan', 'dot', 'pankha')];
const MOONS = [w('चाँद', 'चाद', 'Chaand', 'the moon', 'moon', 'chaand'), w('ऊँट', 'ऊट', 'Oont', 'a camel', 'moon', 'oont'), w('साँप', 'साप', 'Saanp', 'a snake', 'moon', 'saanp'), w('बाँसुरी', 'बासुरी', 'Baansuri', 'a flute', 'moon', 'baansuri'), w('माँ', 'मा', 'Maa', 'mother', 'moon', 'maa')];
const said = (q) => `${q.roman} means ${q.means}. See the ${q.mark === 'dot' ? 'dot' : 'moon dot'} on top: ${q.roman}!`, word = (q) => ({ kind: 'word', say: said(q), mark: q.mark, bare: q.bare, thing: q.thing, means: q.means.replace(/^(a|the) /, '').toUpperCase() });
const STEPS = [
  { kind: 'hello', say: 'Hello kids! Today we learn two marks in Hindi: the anusvar and the chandrabindu.' },
  { kind: 'mark', mark: 'dot', say: 'This is the anusvar: a dot on top of a letter. We say it through the nose.' }, ...DOTS.map(word),
  { kind: 'mark', mark: 'moon', say: 'This is the chandrabindu: a half moon with a dot in it. We say this through the nose too.' }, ...MOONS.map(word),
  { kind: 'both', say: 'Words with the dot: angoor, patang, bandar. Words with the moon dot: chaand, oont, saanp.' }, { kind: 'bye', say: 'Well done, kids! Now you know the dot and the moon dot.' },
];
/** How long each step was before, in milliseconds; it never gets shorter. */
const LEAST = [10420, 12080, 8440, 8440, 8440, 8440, 8440, 13320, 8440, 8440, 8440, 8440, 8440, 12540, 8980];
/** The five rounds, at the end of their step: what is asked, what is said to an answer, in the four languages of the lesson; nothing of it is spoken. `right`: which card. */
const DOT = { en: 'Yes! The dot.', hi: 'हाँ! बिंदी।', mr: 'हो! टिंब.', or: 'ହଁ! ବିନ୍ଦୁ।' }, MOON = { en: 'Yes! The moon dot.', hi: 'हाँ! चंद्रबिंदु।', mr: 'हो! चंद्रबिंदू.', or: 'ହଁ! ଚନ୍ଦ୍ରବିନ୍ଦୁ।' }, WRONG = { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ଆଉ ଥରେ ଦେଖ!' };
const which = (right) => ({ kind: 'mark', cards: ['dot', 'moon'], right, ask: { en: 'Dot or moon dot?', hi: 'बिंदी या चंद्रबिंदु?', mr: 'टिंब की चंद्रबिंदू?', or: 'ବିନ୍ଦୁ ନା ଚନ୍ଦ୍ରବିନ୍ଦୁ?' }, wrong: WRONG, yes: right ? MOON : DOT }), find = (cards, right, more = {}) => ({ kind: 'word', cards, right, ask: { en: 'Which word has the moon dot?', hi: 'किस शब्द में चंद्रबिंदु है?', mr: 'कोणत्या शब्दात चंद्रबिंदू आहे?', or: 'କେଉଁ ଶବ୍ଦରେ ଚନ୍ଦ୍ରବିନ୍ଦୁ ଅଛି?' }, wrong: WRONG, yes: MOON, ...more });
const ROUNDS = { 4: which(0), 6: which(0), 9: which(1), 11: find([['बंदर', 'bandar'], ['साँप', 'saanp']], 1), 13: find([['ऊँट', 'oont'], ['शंख', 'shankh']], 0, { apart: true }) };
/** How long a round takes, in seconds. */
const ROUND = 10;
/** The act needs this long after the mark has settled, in seconds. */
const ACT = { angoor: 5.4, patang: 5.4, bandar: 6.4, shankh: 5.0, pankha: 5.0, chaand: 5.0, oont: 5.6, saanp: 5.2, baansuri: 5.0, maa: 5.6 };

const TIMES = JSON.parse(await fs.readFile(new URL('./anusvar-times.json', import.meta.url), 'utf8')), run = promisify(execFile), key = (i) => `s${String(i + 1).padStart(2, '0')}`;
const CLIPS = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-${key(i)}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const plan = { steps: STEPS.map(({ say, ...s }, i) => {
  const at = TIMES[key(i)]; for (const l of LANGS) { const v = Object.values(at[l]); if (v.some((x, k) => k && x <= v[k - 1]) || v.at(-1) > CLIPS[i][LANGS.indexOf(l)]) throw new Error(`${key(i)} ${l}: the times are not in order, or after the end of the voice`); }
  const last = s.kind === 'word' ? Math.max(...LANGS.map((l) => at[l].on)) + (ACT[s.thing] ?? 4.6) : 0; const length = r1(Math.max(LEAST[i] / 1000, Math.max(...CLIPS[i]) + 1.2, last)), game = ROUNDS[i], more = s.kind === 'both' ? { sides: [DOTS, MOONS].map((l) => l.slice(0, 3).map((q) => ({ word_: q.word, bare: q.bare, thing: q.thing }))) } : {}; return { ...s, ...more, length: game ? r1(length + ROUND) : length, ...(game ? { asks: length, game } : {}), at }; }) };

const stage = {
  id: STAGE,
  _comment: 'Nothing but light: the roof, the desert town, the fort and the sky from gold to night are the play\'s own (app/src/builders/munder.js and its helpers), which also turns the sun and the light of the sky from hour to hour and puts them back when it ends. WRITTEN BY tools/build/anusvar.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: 'Only for a little shine in eyes, grapes and wet things: the sky that is seen is the play\'s.' },
  sun: { position: '-8 5 5', color: '#ffbe74', intensity: 3, _comment: 'Turned by the play from hour to hour.' }, light: { sky: '#c3c2e0', ground: '#b98a58', intensity: 0.9 },
  shadows: true, shadow: { extent: 4.3, mapSize: 2048, centre: '0.1 1.1 -2.2', contact: 0 }, start: { position: '0 1.2 0', facing: 0 }, props: [],
};

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const play = { id: 'munderPlay', build: 'munder', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (was.script.en !== STEPS[i].say) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${STEPS[i].say}"`); const q = STEPS[i], whole = [...DOTS, ...MOONS].find((x) => x.thing === q.thing)?.word; if (whole && !was.script.hi.startsWith(whole)) throw new Error(`step ${i + 1}: the lesson does not say ${whole}`); const duration = Math.round(plan.steps[i].length * 1000); if (duration < LEAST[i]) throw new Error(`step ${i + 1} would be too short`); return { duration, script: was.script, audio: was.audio, show: [play.id] }; });
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('hin-ukg-anusvar-chandrabindu'), link: false, ...(old.next ? { next: old.next } : {}),
  notes: 'The Hindi nose marks, अनुस्वार (ं) and चंद्रबिंदु (ँ), on the roof of a house in a desert town, from the golden evening to the night. A pearl of light lives in a clay lamp; the thin crescent carries a pearl of its own. Each word stands first without its mark, in dull stone, and the thing it names sleeps, grey. At "see the dot on top" the pearl goes in one calm bow and settles over its letter: the word lights in gold, the thing wakes and acts. A touch on the pearl or the word sends it off at once. Five times the child is asked (after the words for monkey, fan, camel and flute, and at the end): dot or moon dot, or which word has the moon dot; a wrong card shakes its head and the round stays open, the right one sends its mark to the word, and lights a lamp for good; left alone, it answers itself. Two cloths sort six of the words by their marks, each lit as it is said; at the end grandmother and grandfather come and paper lamps rise. In steps 2 and 8 the girl and her mother lay a finger to the nose and hum. Every word is made of the whole word as the browser writes it, so each mark is exactly where the font puts it (tools/build/munder-shabd.js). The place is app/stages/munder.json, the play app/src/builders/munder.js; when each word is spoken stands in tools/build/anusvar-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/anusvar.js: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
