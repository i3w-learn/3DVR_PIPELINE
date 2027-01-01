#!/usr/bin/env node
/**
 * Lay the Hindi consonants lesson (व्यंजन) out: a day in the yard of a potter and an old woman who paints signs.
 *
 *   node tools/build/vyanjan.js     writes app/lessons/hin-ukg-vyanjan.json and app/stages/kumhaar.json
 *
 * Each of the 33 letters is pressed in a tile of wet clay; grandmother writes it with a long brush, stroke after stroke, the head line last; it dries, grows thick and
 * hops out. Then the thing whose name begins with it comes onto the potter's wheel at its word and does one quick act, and the letter flies to its niche. The light goes
 * from a golden morning to the evening of Diwali. One view for all 71 steps.
 *
 * The words are what the lesson has always said, in the same order; the recordings are the lesson's own; no step is shorter than it was. All three are checked below. When
 * a letter and a word are said, in each language, stands in tools/build/vyanjan-times.json; every act goes by that. ङ, ञ and ण have no thing: no Hindi word begins with them.
 *
 * What is seen: app/src/builders/kumhaar.js and its helpers. The letters' outlines and strokes: tools/build/kumhaar-akshar.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { forLine } from '../lib/hindibeach.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const ID = 'hin-ukg-vyanjan', NEXT = 'hin-ukg-matra', STAGE = 'kumhaar', EYE = 1.1, LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./vyanjan-times.json', import.meta.url), 'utf8'));
/** How long each kind of step stays up, in milliseconds. */
const LENGTH = { hello: 7000, group: 6000, letter: 5000, thing: 5500 };
/** The last step of each group is longer: a letter without a thing turns about first (`alone`), then comes the round (kumhaar-khel.js), and after the last one all dance (`feast`). */
const MORE = { alone: 2300, round: 8500, feast: 4500 };
const ASK = [['ख', 'कखग'], ['छ', 'जचछ'], ['ट', 'टडठ'], ['द', 'तदन'], ['म', 'मबप'], ['र', 'लवर'], ['श', 'सशह']];
/** The old noises, at their old seconds: the toy train on the wall whistles; duck, lion and elephant call on the wheel. */
const CALLS = [{ id: 'trainCall', step: 1, call: 5.1, sound: 'trainhorn.mp3' }, { id: 'duckCall', word: 'बतख', call: 3.6, sound: 'duck.mp3' }, { id: 'lionCall', word: 'शेर', call: 3.6, sound: 'bigroar.mp3' }, { id: 'elephantCall', word: 'हाथी', call: 3.6, sound: 'elephant.mp3' }];
/** The seven rows of the alphabet: [letter, the word that begins with it, what that is]. */
const GROUPS = [
  { name: 'क वर्ग', say: { en: 'Now look at the ka group.', hi: 'अब क वर्ग देखो।' }, letters: [['क', 'कमल', 'a lotus'], ['ख', 'खरगोश', 'a rabbit'], ['ग', 'गमला', 'a flowerpot'], ['घ', 'घर', 'a house'], ['ङ']] },
  { name: 'च वर्ग', say: { en: 'Now look at the cha group.', hi: 'अब च वर्ग देखो।' }, letters: [['च', 'चम्मच', 'a spoon'], ['छ', 'छाता', 'an umbrella'], ['ज', 'जहाज़', 'a ship'], ['झ', 'झंडा', 'a flag'], ['ञ']] },
  { name: 'ट वर्ग', say: { en: 'Now look at the ta group.', hi: 'अब ट वर्ग देखो।' }, letters: [['ट', 'टमाटर', 'a tomato'], ['ठ', 'ठेला', 'a cart'], ['ड', 'डमरू', 'a small drum'], ['ढ', 'ढोल', 'a drum'], ['ण']] },
  { name: 'त वर्ग', say: { en: 'Now look at the tha group.', hi: 'अब त वर्ग देखो।' }, letters: [['त', 'तरबूज़', 'a watermelon'], ['थ', 'थाली', 'a plate'], ['द', 'दरवाज़ा', 'a door'], ['ध', 'धनुष', 'a bow'], ['न', 'नारियल', 'a coconut']] },
  { name: 'प वर्ग', say: { en: 'Now look at the pa group.', hi: 'अब प वर्ग देखो।' }, letters: [['प', 'पतंग', 'a kite'], ['फ', 'फल', 'fruit'], ['ब', 'बतख', 'a duck'], ['भ', 'भालू', 'a bear'], ['म', 'मछली', 'a fish']] },
  { name: 'य र ल व', say: { en: 'Now look at ya ra la va.', hi: 'अब य र ल व देखो।' }, letters: [['य', 'याक', 'a yak'], ['र', 'रेल', 'a train'], ['ल', 'लट्टू', 'a spinning top'], ['व', 'वन', 'a forest']] },
  { name: 'श ष स ह', say: { en: 'Now look at sha sha sa ha.', hi: 'अब श ष स ह देखो।' }, letters: [['श', 'शेर', 'a lion'], ['ष', 'षट्कोण', 'a hexagon'], ['स', 'सेब', 'an apple'], ['ह', 'हाथी', 'an elephant']] },
];
const SAY = {
  hello: { en: 'Hello kids! Let us learn the Hindi consonants.', hi: 'नमस्ते बच्चो! चलो, हिंदी के व्यंजन सीखें।' },
  letter: (c) => ({ en: `This is ${c.char}.`, hi: `यह ${c.char} है।` }),
};
const file = lessonFile(ID), old = JSON.parse(await fs.readFile(file, 'utf8')), { steps, add } = stepsFor(ID, await loadTables(), old), plan = [], PLAY = 'kumhaar';
const step = (say, kind, { ends = null, ...more } = {}) => { const at = TIMES[`s${String(plan.length + 1).padStart(2, '0')}`], from = LENGTH[kind] + (ends && kind === 'letter' ? MORE.alone : 0), long = ends ? from + MORE.round + (ends.feast ? MORE.feast : 0) : LENGTH[kind], own = CALLS.filter((c) => c.step === plan.length + 1 || (c.word && c.word === more.word)); add(say, long, { show: [PLAY, ...own.map((c) => c.id)] }); plan.push({ kind, length: long / 1000, at, ...more, ...(ends ? { round: { ...ends, from: from / 1000, right: [...ASK[ends.n][1]].indexOf(ASK[ends.n][0]) } } : {}) }); };
step(SAY.hello, 'hello'); let n = 0;
for (const [r, g] of GROUPS.entries()) { step(g.say, 'group', { name: g.name, row: g.letters.map((_, k) => n + k) }); for (const [k, [char, word, english]] of g.letters.entries()) { const ends = k === g.letters.length - 1 ? { n: r, many: g.letters.length, ...(r === GROUPS.length - 1 ? { feast: true } : {}) } : null; step(SAY.letter({ char }), 'letter', { n, char, name: g.name, ends: word ? null : ends }); if (word) step(forLine(char, word, english), 'thing', { n, char, word, english: english.replace(/^an? /, ''), ends }); n += 1; } }
if (n !== 33) throw new Error(`${n} letters`);
/* the small line under a word, in the language of the lesson: what the voice says after "that is"; where the word is the same it is not written twice */ for (const [i, p] of plan.entries()) if (p.kind === 'thing') p.small = { mr: /म्हणजे (.+?)\.?$/.exec(steps[i].script.mr)?.[1] ?? '', or: /ମାନେ (.+?)।?$/.exec(steps[i].script.or)?.[1] ?? '' };

const stage = {
  id: STAGE,
  _comment: 'The yard of a potter and an old woman who paints signs. All that is seen is the lesson\'s own (app/src/builders/kumhaar.js and its helpers); its sun and its light go with the play, from morning to evening. WRITTEN BY tools/build/vyanjan.js: change the place there, not here.',
  sky: { hdri: 'dhulai.jpg', intensity: 0.42, _comment: 'A yard with warm walls all round, for the soft light from it and for the shine of wet colour, steel and eyes.' },
  sun: { position: '-6 4 5', color: '#ffc06a', intensity: 2.9, _comment: 'Low, from the left behind the child.' },
  light: { sky: '#cfd8f4', ground: '#a8754c', intensity: 0.62 },
  fog: { color: '#d8c4a4', near: 30, far: 120 },
  shadows: true, shadow: { extent: 3.4, mapSize: 2048, centre: '0 0.7 -1.9', contact: 0 },
  start: { position: `0 ${EYE} 0`, facing: 0 }, props: [],
};
const lesson = {
  id: ID, template: 'identify', stage: STAGE, music: musicOf('hin-ukg-vyanjan'), next: NEXT,
  notes: 'The 33 Hindi consonants in the yard of a potter and a sign painter (app/stages/kumhaar.json, app/src/builders/kumhaar.js). Each letter is pressed in a tile of wet clay; grandmother writes it with a long brush in the order of its strokes, the head line last; it dries, grows thick and hops out. At its word the thing comes onto the potter\'s wheel and does one quick act, its name painted under it, the first letter in the colour of its row; then the letter flies to its niche in the shelf. Morning turns to the evening of Diwali. ङ, ञ and ण have no thing: no Hindi word begins with them. Runs on into the matras. Words and times come from tools/build/vyanjan.js and tools/build/vyanjan-times.json: change them there.',
  objects: [{ id: PLAY, build: 'kumhaar', contact: false, params: { plan: JSON.stringify({ eye: EYE, steps: plan }) }, position: '0 0 0' }, ...CALLS.map(({ id, call, sound }) => ({ id, build: 'kumhaar', contact: false, castShadow: false, params: { call }, sound, position: '0 1.2 -2.2' }))], steps,
};
if (steps.length !== old.steps.length) throw new Error('the number of steps would change');
for (const [i, s] of steps.entries()) { const b = old.steps[i]; if (JSON.stringify(b.script) !== JSON.stringify(s.script) || b.audio !== s.audio) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LENGTH[plan[i].kind]) throw new Error(`step ${i + 1} would be shorter`); for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, s.audio)); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps, ${plan.reduce((a, s) => a + s.length, 0)} s; app/stages/${STAGE}.json`);
