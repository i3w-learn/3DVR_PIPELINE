#!/usr/bin/env node
/**
 * Lay "First, second, third: the race" out as one afternoon at a village fair, and write its place.
 *
 *   node tools/build/ordinal.js     writes app/stages/hod.json and app/lessons/math-lkg-ordinal-numbers.json
 *
 * ## The one rule
 *
 * The race is seen exactly from the side, and runs from the child's left to their right: who is ahead is read in one look, at every moment.
 * Each goes through the gate AT the word that says it "comes first" (second ...), in each of the four languages, whatever is touched. That is counted in
 * app/src/builders/hod-daud.js and proved by tools/test/ordinal-race.test.js.
 *
 *   1  all five before the fair in the evening sun; the children wave                RACE
 *   2  ready: they crouch; steady: quite still; go: the flag falls                   GO
 *   3 to 7  the next one through the gate, round to the child, its ribbon with the figure on its breast; who is in stands behind, in order
 *                                                                                     1 FIRST ... 5 FIFTH, LAST
 *   8  the first and the last, near; the others quiet behind them                      FIRST, LAST
 *   9  all five on a wooden stand of five steps, each at its word                       1 2 3 4 5
 * After 3, 5, 7, 8 and 9 something is asked with three cards (GAME).
 *
 * When each word is spoken, in each of the four languages, stands in tools/build/ordinal-times.json. What is said and its recordings are the lesson's own: they are
 * read out of the lesson file as it stands and written back (checked below). No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-ordinal-numbers', STAGE = 'hod', LANGS = ['en', 'hi', 'mr', 'or'];
/** What is said, in English: the lesson must agree. How long each step was before; it never gets shorter. */
const SAYS = ['Hello kids! It is race day at the village fair. Five animals will run a race.', 'Ready, steady, go! Who will come first?', 'The horse comes first. The horse is first!', 'The camel comes second. The camel is second.', 'The donkey comes third. The donkey is third.', 'The goat comes fourth. The goat is fourth.', 'The duck comes fifth. The duck is last.', 'The horse is first. The duck is last. First and last!', 'First, second, third, fourth, fifth. Well done, kids!'];
const LEAST = [9, 13, 8.5, 8.5, 8.5, 8.5, 8.5, 9, 9.5];
const TIMES = JSON.parse(await fs.readFile(new URL('./ordinal-times.json', import.meta.url), 'utf8'));
const run = promisify(execFile), CLIPS = await Promise.all(SAYS.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`)]).then(({ stdout }) => Math.round(Number(stdout) * 100) / 100)))));

/** Each place's own colour: its ribbon (INKS in app/src/builders/hod-cheez.js) and its word. */
const INKS = ['#c5301c', '#1a5fa8', '#2c7d3c', '#7a3f9e', '#c45a10'];
const PLACES = [['FIRST', 'पहला'], ['SECOND', 'दूसरा'], ['THIRD', 'तीसरा'], ['FOURTH', 'चौथा'], ['FIFTH', 'पाँचवाँ']];
/**
 * The words. `at`: the spoken word that brings it, `again`: that which makes it beat once more; `till`: how long it stays, when it goes before the step ends. `flat`: where in the picture [across, down, how high a letter: parts of the picture];
 * `lens`: the same in a headset [degrees to the right, metres over the eye, metres away, how high a letter in metres].
 */
const place = (k, flat, lens, more) => ({ word: PLACES[k][0], small: PLACES[k][1], figure: String(k + 1), ink: INKS[k], flat, lens, ...more });
const comes = (k, flat = [0.80, 0.155, 0.085], lens = [8, 1.18, 2.9, 0.22], more = {}) => place(k, flat, lens, { at: 'cross', again: 'name', ...more });
const SIGNS = [
  [{ word: 'RACE', small: 'दौड़', ink: INKS[0], at: 'race', flat: [0.445, 0.120, 0.079], lens: [-4, 0.92, 2.6, 0.24] }],
  [{ word: 'GO', small: 'दौड़ो', ink: INKS[2], at: 'go', till: 4.2, flat: [0.14, 0.12, 0.080], lens: [-18, 0.85, 2.8, 0.24] }],
  [comes(0)], [comes(1, [0.80, 0.155, 0.072], [9, 1.25, 2.9, 0.21])], [comes(2, [0.54, 0.120, 0.074], [4, 1.1, 2.9, 0.21])], [comes(3, [0.545, 0.120, 0.072], [2, 0.95, 2.8, 0.20])],
  [comes(4, [0.72, 0.108, 0.066], [8, 0.95, 2.9, 0.19], { until: 'name' }), { word: 'LAST', small: 'आख़िरी', ink: INKS[4], at: 'name', flat: [0.72, 0.110, 0.075], lens: [8, 0.95, 2.9, 0.22] }],
  [place(0, [0.265, 0.078, 0.052], [-17, 1.15, 2.9, 0.17], { at: 'first', again: 'first2' }), { word: 'LAST', small: 'आख़िरी', ink: INKS[4], at: 'last', again: 'last2', flat: [0.79, 0.110, 0.076], lens: [16, 1.0, 2.9, 0.20] }],
  PLACES.map((_, k) => ({ word: PLACES[k][0], small: PLACES[k][1], ink: INKS[k], at: 'each', nth: k, flat: [[0.275, 0.43, 0.58, 0.735, 0.89][k], 0.065, 0.040], lens: [[-26, -11.5, 0, 13.5, 25][k], [0.75, 0.99, 0.54, 0.15, -0.16][k], 2.2, 0.17] })),
];
/**
 * What is asked after five of the lines (written, never spoken): three cards, which is right, in the four languages. `wait`: so long after the last word the question comes.
 */
const say = (en, hi, mr, or) => ({ en, hi, mr, or }), CALLED = { ghoda: say('horse', 'घोड़ा', 'घोडा', 'ଘୋଡ଼ା'), oont: say('camel', 'ऊँट', 'उंट', 'ଓଟ'), gadha: say('donkey', 'गधा', 'गाढव', 'ଗଧ'), bakri: say('goat', 'बकरी', 'शेळी', 'ଛେଳି'), battakh: say('duck', 'बत्तख', 'बदक', 'ବତକ') }, AGAIN = say('Look again!', 'फिर से देखो!', 'पुन्हा बघा!', 'ପୁଣି ଦେଖ!');
const GAME = {
  3: { cards: ['ghoda', 'battakh', 'bakri'], right: 0, wait: 1.0, ask: say('Who is first?', 'पहला कौन है?', 'पहिला कोण आहे?', 'କିଏ ପ୍ରଥମ?'), yes: say('Yes! The horse is first!', 'हाँ! घोड़ा पहला है!', 'हो! घोडा पहिला आहे!', 'ହଁ! ଘୋଡ଼ା ପ୍ରଥମ!') },
  5: { cards: ['gadha', 'oont', 'ghoda'], right: 0, wait: 1.0, ask: say('Who came third?', 'तीसरे नंबर पर कौन आया?', 'तिसऱ्या क्रमांकावर कोण आले?', 'ତୃତୀୟ ସ୍ଥାନରେ କିଏ ଆସିଲା?'), yes: say('Yes! The donkey is third!', 'हाँ! गधा तीसरा है!', 'हो! गाढव तिसरे आहे!', 'ହଁ! ଗଧ ତୃତୀୟ!') },
  7: { cards: ['battakh', 'bakri', 'oont'], right: 0, wait: 2.8, ask: say('Who is last?', 'सबसे आख़िरी कौन है?', 'सगळ्यात शेवटी कोण आहे?', 'ସବୁଠୁ ଶେଷରେ କିଏ?'), yes: say('Yes! The duck is last!', 'हाँ! बत्तख सबसे आख़िरी है!', 'हो! बदक सगळ्यात शेवटी आहे!', 'ହଁ! ବତକ ସବୁଠୁ ଶେଷରେ!') },
  8: { cards: ['oont', 'battakh', 'gadha'], right: 0, wait: 1.0, ask: say('Who came after the horse?', 'घोड़े के बाद कौन आया?', 'घोड्यानंतर कोण आले?', 'ଘୋଡ଼ା ପରେ କିଏ ଆସିଲା?'), yes: say('Yes! The camel is second!', 'हाँ! ऊँट दूसरा है!', 'हो! उंट दुसरा आहे!', 'ହଁ! ଓଟ ଦ୍ୱିତୀୟ!') },
  9: { cards: ['bakri', 'gadha', 'battakh'], right: 0, wait: 1.2, ask: say('Who is fourth?', 'चौथा कौन है?', 'चौथे क्रमांकावर कोण आहे?', 'ଚତୁର୍ଥ କିଏ?'), yes: say('Yes! The goat is fourth!', 'हाँ! बकरी चौथी है!', 'हो! शेळी चौथी आहे!', 'ହଁ! ଛେଳି ଚତୁର୍ଥ!') },
};
/** The right card is the first in the lists above; where it lies among the three, so that it is not always the same place. */
const LIES = { 3: 0, 5: 1, 7: 2, 8: 1, 9: 0 };
/** Seconds: the cards are up and wait for a child, and then the right one answers by itself and there is time for joy (jadukhel.js: 4.5). */
const CHOOSE = 7.4, JOY = 4.5;
const gameOf = (n) => { const g = GAME[n]; if (!g) return null; const cards = g.cards.slice(1); cards.splice(LIES[n], 0, g.cards[0]); return { cards, right: LIES[n], from: Object.fromEntries(LANGS.map((l, i) => [l, Math.round((CLIPS[n - 1][i] + g.wait) * 100) / 100])), ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: AGAIN[l], names: cards.map((c) => CALLED[c][l]) }])) }; };
/** The racers' own voices, at the second of their step at which they were always heard. */
const CALLS = { 3: ['horseVoice', 'horse.mp3', 4], 5: ['donkeyVoice', 'donkey.mp3', 4], 6: ['goatVoice', 'goat.mp3', 4], 7: ['duckVoice', 'duck.mp3', 5.2] };

const plan = { steps: SAYS.map((_, i) => ({ number: i + 1, signs: SIGNS[i], ...(GAME[i + 1] && { game: gameOf(i + 1) }), ...(CALLS[i + 1] && { call: { id: CALLS[i + 1][0], at: CALLS[i + 1][2] } }), length: Math.round(Math.max(LEAST[i], Math.max(...CLIPS[i]) + 1, GAME[i + 1] ? Math.max(...CLIPS[i]) + GAME[i + 1].wait + CHOOSE + JOY : 0) * 10) / 10, at: Object.fromEntries(LANGS.map((l) => [l, TIMES[l][`s${i + 1}`]])) })) };
for (const s of plan.steps) for (const l of LANGS) for (const w of s.signs.flatMap((q) => [q.at, q.again, q.until].filter(Boolean))) if (s.at[l]?.[w] === undefined) throw new Error(`step ${s.number}, ${l}: no time for the word "${w}"`);

const stage = {
  id: STAGE,
  _comment: 'A village fair on a wide green after harvest, late in the afternoon, for "First, second, third: the race". Sky, hills, tents, wheel, track and gate are the play\'s own (app/src/builders/hod.js and its helpers), because the ground goes by under the runners. WRITTEN BY tools/build/ordinal.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.22, _comment: 'Only for a little shine in eyes and hair: the sky that is seen is the play\'s.' },
  sun: { position: '-7.70 4.40 4.62', color: '#ffd29a', intensity: 2.9, _comment: 'Low and gold from the left, a little on our side: every face is in the light.' },
  light: { sky: '#a9c6ee', ground: '#8a6a3c', intensity: 1.10 },
  fog: { color: '#ecd9b4', near: 200, far: 2000 },
  shadows: true, shadow: { extent: 7.0, mapSize: 2048, centre: '0.4 0.6 -6', contact: 0 },
  start: { position: '0 1.12 0', facing: 0 }, props: [],
};
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== SAYS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${SAYS.length} here`);
const play = { id: 'race', build: 'hod', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const voices = Object.values(CALLS).map(([id, sound]) => ({ id, build: 'hodawaaz', contact: false, sound, position: '0 0 0' }));
const steps = old.steps.map((was, i) => { if (was.script.en !== SAYS[i]) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${SAYS[i]}"`); return { duration: Math.round(plan.steps[i].length * 1000), script: was.script, audio: was.audio, show: [play.id, ...(CALLS[i + 1] ? [CALLS[i + 1][0]] : [])] }; });
const lesson = { id: LESSON, template: 'identify', stage: STAGE, music: musicOf('math-lkg-ordinal-numbers'), notes: 'First to fifth, and first and last, as a race at a village fair, seen exactly from the side and run from left to right. A horse, a camel, a donkey, a goat and a duck stand before the fair (RACE); a girl lets the starting flag fall and they run, the ground going by under them (GO); then one step each: the next one goes through the gate of marigolds at the very word that says so, comes round to the child, and a boy pins on its ribbon with the figure as it is named again, while those who are in stand behind in their order (FIRST to FIFTH); the first and the last (FIRST, LAST); and all five in order, each at its word. The duck is last, and nobody laughs at her. The place is app/stages/hod.json, the play app/src/builders/hod.js; who is where is counted in hod-daud.js and proved by tools/test/ordinal-race.test.js. When each word is spoken stands in tools/build/ordinal-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/ordinal.js: change them there.', objects: [play, ...voices], steps };
for (const [i, s] of steps.entries()) if (s.duration < LEAST[i] * 1000) throw new Error(`step ${i + 1} would be shorter than it was`);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.map((s) => s.duration).join(' ')}`);
