#!/usr/bin/env node
/**
 * "Naming words": a girl walks to school through her hill town after sunrise and gathers eight names in her picture album.
 *
 *   node tools/build/namingwords.js    rewrites app/stages/dhalaan.json and app/lessons/eng-ukg-naming-words.json
 *
 * The child is to take away each name, and that names come in four kinds. The album has four pages in four colours with four signs that are read without letters:
 * PERSON red, ANIMAL green, PLACE blue, THING orange. At "... is a person" the red page lights; at "Teacher!" the word stands in the same red and the picture flies
 * into that page.
 *
 *   1 the empty album: its pages light as people, animals, places, things are said     2 teacher  3 doctor (teddy)  4 cow (eats from her hand)  5 dog (gives a paw)
 *   6 school (bell, door)  7 park (gate, swing, slide)  8 bag (opens)  9 ball (rolls, bounces)     10 the eight pictures light at their names
 *
 * What is said is not changed by this tool and no step is shorter than it was: both are checked below. When a word is said stands in tools/build/namingwords-times.json.
 * After steps 3, 5, 7 and 9 one small thing is asked (GAME), and after the last sentence three pictures wait to be put back (LOOSE); all that is written, never spoken. Place and people: app/src/builders/dhalaan.js and its helpers.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-ukg-naming-words', STAGE = 'dhalaan', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./namingwords-times.json', import.meta.url), 'utf8'));
/** What each step had before this tool, in thousandths of a second: none may be shorter. The steps with a question are longer. */
const LEAST = [9500, 8000, 8000, 9500, 8500, 9500, 9000, 8000, 8000, 12000], LENGTH = [9500, 8000, 17500, 9500, 18000, 9500, 17500, 8000, 17000, 27000];
const HUES = [['#c62a20', '#7a1512'], ['#26783a', '#113f1c'], ['#1c5cab', '#0d3264'], ['#d8700a', '#7f3e04']], TITLE = ['#8a3ba0', '#4c1a5c'];
const STEPS = [
  { word: 'NAMING WORDS', hindi: 'संज्ञा' }, { word: 'TEACHER', hindi: 'शिक्षिका' }, { word: 'DOCTOR', hindi: 'डॉक्टर' }, { word: 'COW', hindi: 'गाय' }, { word: 'DOG', hindi: 'कुत्ता' },
  { word: 'SCHOOL', hindi: 'विद्यालय' }, { word: 'PARK', hindi: 'पार्क' }, { word: 'BAG', hindi: 'बस्ता' }, { word: 'BALL', hindi: 'गेंद' }, { word: 'NAMING WORDS', hindi: 'संज्ञा' },
];
/** The four pages, in the words of the voice. */
const KINDS = { en: ['Person', 'Animal', 'Place', 'Thing'], hi: ['व्यक्ति', 'जानवर', 'जगह', 'चीज़'], mr: ['व्यक्ती', 'प्राणी', 'जागा', 'वस्तू'], or: ['ବ୍ୟକ୍ତି', 'ପ୍ରାଣୀ', 'ସ୍ଥାନ', 'ଜିନିଷ'] };
const WRONG = { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' };
/** After which step: from which second, which three pages are on the cards, which one is right, and what is written. */
const GAME = {
  3: { from: 8.4, cards: [2, 0, 1], right: 1, ask: { en: 'Doctor: what is it?', hi: 'डॉक्टर: यह क्या है?', mr: 'डॉक्टर: हे काय आहे?', or: 'ଡାକ୍ତର: ଏହା କ\'ଣ?' }, yes: { en: 'Yes! A person!', hi: 'हाँ! व्यक्ति!', mr: 'हो! व्यक्ती!', or: 'ହଁ! ବ୍ୟକ୍ତି!' } },
  5: { from: 9.0, cards: [1, 3, 0], right: 0, ask: { en: 'Dog: what is it?', hi: 'कुत्ता: यह क्या है?', mr: 'कुत्रा: हे काय आहे?', or: 'କୁକୁର: ଏହା କ\'ଣ?' }, yes: { en: 'Yes! An animal!', hi: 'हाँ! जानवर!', mr: 'हो! प्राणी!', or: 'ହଁ! ପ୍ରାଣୀ!' } },
  7: { from: 8.4, cards: [0, 1, 2], right: 2, ask: { en: 'Park: what is it?', hi: 'पार्क: यह क्या है?', mr: 'बाग: हे काय आहे?', or: 'ପାର୍କ: ଏହା କ\'ଣ?' }, yes: { en: 'Yes! A place!', hi: 'हाँ! जगह!', mr: 'हो! जागा!', or: 'ହଁ! ସ୍ଥାନ!' } },
  9: { from: 7.9, cards: [1, 3, 2], right: 1, ask: { en: 'Ball: what is it?', hi: 'गेंद: यह क्या है?', mr: 'चेंडू: हे काय आहे?', or: 'ବଲ: ଏହା କ\'ଣ?' }, yes: { en: 'Yes! A thing!', hi: 'हाँ! चीज़!', mr: 'हो! वस्तू!', or: 'ହଁ! ଜିନିଷ!' } },
};
/** Free play after the last sentence: three pictures have slipped out of the album (`which` of the eight), from which second, and when each flies home by itself. */
const LOOSE = { which: [2, 4, 7], from: 10.6, by: [18.6, 20.6, 22.4], says: {
  en: { ask: 'Touch a picture!', page: 'Now touch its page!', wrong: WRONG.en, done: 'Well done!' }, hi: { ask: 'एक तस्वीर को छुओ!', page: 'अब उसका पन्ना छुओ!', wrong: WRONG.hi, done: 'शाबाश!' },
  mr: { ask: 'एका चित्राला हात लाव!', page: 'आता त्याच्या पानाला हात लाव!', wrong: WRONG.mr, done: 'शाब्बास!' }, or: { ask: 'ଗୋଟିଏ ଛବି ଛୁଅଁ!', page: 'ଏବେ ତା\'ର ପୃଷ୍ଠା ଛୁଅଁ!', wrong: WRONG.or, done: 'ସାବାସ!' },
} };
const by = (fn) => Object.fromEntries(LANGS.map((l) => [l, fn(l)]));
const gameOf = (g) => ({ cards: g.cards, right: g.right, ...by((l) => ({ ask: g.ask[l], yes: g.yes[l], wrong: WRONG[l], names: KINDS[l] })) });
const when = (i) => by((l) => (i === 0 ? { name: TIMES.title[l], people: TIMES.first[l][0], animals: TIMES.first[l][1], places: TIMES.first[l][2], things: TIMES.first[l][3] } : i === 9 ? { name: TIMES.end[l], each: TIMES.last[l], end: TIMES.end[l] } : { kind: TIMES.kind[l][i - 1], name: TIMES.name[l][i - 1] }));
const plan = { names: KINDS, steps: STEPS.map(({ word, hindi }, i) => { const [hue, deep] = i === 0 || i === 9 ? TITLE : HUES[(i - 1) >> 1], g = GAME[i + 1]; return { word, hindi, hue, deep, length: LENGTH[i] / 1000, at: when(i), ...(g ? { yours: by(() => g.from), game: gameOf(g) } : {}), ...(i === 9 ? { loose: LOOSE } : {}) }; }) };

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
const stage = {
  id: STAGE,
  _comment: 'A small square in a hill town a little after sunrise, with a low school, a clinic with a green plus and the gate of a park, for the lesson about naming words. All that is seen is the lesson\'s own (app/src/builders/dhalaan.js and its helpers), which also turns the light and puts it back when it ends. WRITTEN BY tools/build/namingwords.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.4, _comment: 'Only for the shine in brass and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-7 5 6', color: '#ffc27c', intensity: 3, _comment: 'Turned by the play.' },
  light: { sky: '#b4c8ea', ground: '#a98f68', intensity: 0.8 },
  shadows: true, shadow: { extent: 7, mapSize: 2048, centre: '0 1 -4', contact: 0 }, start: { position: '0 1.15 0', facing: 0 }, props: [],
};
const play = { id: 'namesPlay', build: STAGE, contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
/** Nothing to see: only a noise, at its second, as it always was. */
const noise = (id, sound, call) => ({ id, build: STAGE, params: { call }, sound, position: '-0.2 1.2 -2.4', contact: false, castShadow: false });
const NOISES = { 4: noise('cowMoo', 'cow.mp3', 3.4), 5: noise('dogBark', 'dog.mp3', 4.45), 6: noise('schoolBell', 'templebell.mp3', 4.1) }, steps = [];
for (const [i, s] of old.steps.entries()) { for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, s.audio)); if (s.audio !== `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`) throw new Error(`step ${i + 1} would change what is said`); if (LENGTH[i] < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); const n = NOISES[i + 1]; steps.push({ ...s, duration: LENGTH[i], show: [play.id, ...(n ? [n.id] : [])] }); }
const lesson = {
  ...old, stage: STAGE, music: musicOf('eng-ukg-naming-words'),
  notes:
    'A girl walks to school through her hill town a little after sunrise and gathers eight names in her picture album (app/stages/dhalaan.json, app/src/builders/dhalaan.js). The album has four pages, each with its own colour and a sign that needs no letters: PERSON red, ANIMAL green, PLACE blue, THING orange. Step 1: the empty album; its pages light as people, animals, places and things are said. ' +
    'Steps 2 to 9: the teacher greets her with a book in her hands; the doctor kneels down beside her and listens to her teddy; the cow with her bell eats from her hand; the dog runs up and gives its paw; the school\'s bell swings and its door opens; the child goes through the gate into the park, the girl pushes her friend on the swing, a boy comes down the slide; the bag opens; the ball rolls and bounces. At "...is a person" the page of that kind lights; at the name the word stands in the same colour and the picture flies into the page. Step 10: the eight pictures light one after another as they are named and the real ones answer; then three pictures slip out and can be put back on their pages (touch a picture, then its page). ' +
    'After steps 3, 5, 7 and 9 a small question is written (never spoken) with three of the signs as cards; the right one answers by itself if nobody chooses. Words, layout and times come from tools/build/namingwords.js and tools/build/namingwords-times.json: change them there.',
  objects: [play, ...Object.values(NOISES)], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
