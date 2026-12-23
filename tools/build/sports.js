#!/usr/bin/env node
/**
 * Lay the sports and games lesson out as a little play on a plain page.
 *
 *   node tools/build/sports.js    writes app/stages/khelmanch.json
 *                                 and app/lessons/gk-lkg-sports-equipment.json
 *
 * Two children, a girl in red and a boy in blue, on one low strip of green
 * close to the child, on one soft blue page with nothing else on it. For each
 * of six games there are two steps. "This is a bat.": the thing alone and
 * big, turning a little, with its name; a child runs up and takes it. "Cricket
 * is played with a bat and a ball.": the two play the game, side to side
 * across the picture, each thing coming into play at its own word. The play is
 * app/src/builders/khelnatak.js.
 *
 * When each word is said is different in each language's clip: `cues` below is
 * read off the loudness of the clips themselves. If a clip is recorded again,
 * measure it again.
 *
 * The words are written HERE, in English and Hindi (`say`), and are what the
 * lesson has always said, in the same order, so the clips recorded for them
 * (gk-lkg-sports-equipment-s01.mp3 …) still belong to them. Marathi and Odia
 * come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-sports-equipment';
const STAGE = 'khelmanch';

const font = await loadFont();
const tables = await loadTables();

/** The strip of green: its top 0.28 m up, its middle 2.65 m in front of the child, so the feet on it are above a teacher's bar of words. */
const STAND = { y: 0.28, z: -2.65 };
const PAGE = '#a9d8f5', GLOW = '#d6eefc';

const INK = { title: '#6a2c91', cricket: '#d42027', football: '#1b3f9c', badminton: '#7a22cf', hockey: '#0b7d6c', basketball: '#e2560a', tennis: '#c43a10' };

/**
 * The steps: what is done, the word (a slash is a space), its Hindi, its colour,
 * what is said, and the seconds its words are said in each language: first the
 * one the written word comes at, then the ones the play acts at.
 */
const STEPS = [
  {
    act: 'hello', word: 'GAMES', hindi: 'खेल', ink: INK.title, length: 11000,
    say: { en: 'Hello kids! Playing games keeps us fit. Every game has its own equipment.', hi: 'नमस्ते बच्चो! खेलना सेहत के लिए अच्छा है। हर खेल का अपना सामान होता है।' },
    // games · fit · its own equipment
    cues: { en: [1.7, 2.4, 4.1], hi: [1.8, 2.15, 4.6], mr: [1.85, 2.9, 5.9], or: [2.45, 3.1, 6.2] },
  },
  {
    act: 'thing:bat:red', word: 'BAT', hindi: 'बल्ला', ink: INK.cricket, length: 6000,
    say: { en: 'This is a bat.', hi: 'यह बल्ला है।' },
    cues: { en: [0.8], hi: [0.5], mr: [0.5], or: [0.8] },
  },
  {
    act: 'cricket', word: 'CRICKET', hindi: 'क्रिकेट', ink: INK.cricket, length: 8500,
    say: { en: 'Cricket is played with a bat and a ball.', hi: 'क्रिकेट बल्ले और गेंद से खेलते हैं।' },
    // cricket · a bat · a ball
    cues: { en: [0.45, 1.65, 2.5], hi: [0.3, 1.3, 1.75], mr: [0.3, 1.4, 1.95], or: [0.3, 1.1, 1.75] },
  },
  {
    act: 'thing:football:red', word: 'FOOTBALL', hindi: 'फ़ुटबॉल', ink: INK.football, length: 6000,
    say: { en: 'This is a football.', hi: 'यह फ़ुटबॉल है।' },
    cues: { en: [0.8], hi: [0.5], mr: [0.5], or: [0.8] },
  },
  {
    act: 'football', word: 'FOOTBALL', hindi: 'फ़ुटबॉल', ink: INK.football, length: 8500,
    say: { en: 'In football we kick the ball into the goal.', hi: 'फ़ुटबॉल को पैर से मारकर गोल में डालते हैं।' },
    // football · kick · goal
    cues: { en: [0.45, 1.8, 2.75], hi: [0.3, 1.5, 2.45], mr: [0.3, 2.5, 3.45], or: [0.35, 2.1, 3.0] },
  },
  {
    act: 'thing:racket:blue', word: 'RACKET', hindi: 'रैकेट', ink: INK.badminton, length: 6000,
    say: { en: 'This is a racket.', hi: 'यह रैकेट है।' },
    cues: { en: [0.75], hi: [0.5], mr: [0.5], or: [0.8] },
  },
  {
    act: 'badminton', word: 'BADMINTON', hindi: 'बैडमिंटन', ink: INK.badminton, length: 8500,
    say: { en: 'Badminton is played with a racket and a shuttlecock.', hi: 'बैडमिंटन रैकेट और शटलकॉक से खेलते हैं।' },
    // badminton · a racket · a shuttlecock
    cues: { en: [0.4, 1.7, 2.6], hi: [0.3, 1.0, 1.95], mr: [0.25, 1.5, 2.35], or: [0.35, 1.05, 2.3] },
  },
  {
    act: 'thing:stick:red', word: 'HOCKEY/STICK', hindi: 'हॉकी स्टिक', ink: INK.hockey, length: 6000,
    say: { en: 'This is a hockey stick.', hi: 'यह हॉकी स्टिक है।' },
    cues: { en: [0.8], hi: [0.5], mr: [0.5], or: [0.8] },
  },
  {
    act: 'hockey', word: 'HOCKEY', hindi: 'हॉकी', ink: INK.hockey, length: 9000,
    say: { en: 'Hockey is played with a stick and a ball. Hockey is our national game.', hi: 'हॉकी स्टिक और गेंद से खेलते हैं। हॉकी हमारा राष्ट्रीय खेल है।' },
    // hockey · a stick · a ball · Hockey is … · national game
    cues: { en: [0.45, 1.45, 2.25, 3.35, 4.3], hi: [0.3, 0.5, 1.1, 3.0, 3.7], mr: [0.25, 0.5, 1.6, 3.35, 4.6], or: [0.35, 0.6, 1.4, 3.15, 3.8] },
  },
  {
    act: 'thing:basketball:red', word: 'BASKETBALL', hindi: 'बास्केटबॉल', ink: INK.basketball, length: 6000,
    say: { en: 'This is a basketball.', hi: 'यह बास्केटबॉल है।' },
    cues: { en: [0.75], hi: [0.5], mr: [0.5], or: [0.8] },
  },
  {
    act: 'basketball', word: 'BASKETBALL', hindi: 'बास्केटबॉल', ink: INK.basketball, length: 8500,
    say: { en: 'In basketball we throw the ball up into the hoop.', hi: 'बास्केटबॉल को ऊपर बास्केट में डालते हैं।' },
    // basketball · throw … up · the hoop
    cues: { en: [0.45, 1.9, 2.85], hi: [0.3, 1.2, 2.1], mr: [0.25, 2.1, 3.0], or: [0.35, 2.1, 3.25] },
  },
  {
    act: 'thing:tennis:blue', word: 'RACKET', hindi: 'रैकेट', ink: INK.tennis, length: 6000,
    say: { en: 'This is a racket.', hi: 'यह रैकेट है।' },
    cues: { en: [0.75], hi: [0.5], mr: [0.5], or: [0.8] },
  },
  {
    act: 'tennis', word: 'TENNIS', hindi: 'टेनिस', ink: INK.tennis, length: 8500,
    say: { en: 'Tennis is played with a racket and a ball.', hi: 'टेनिस रैकेट और गेंद से खेलते हैं।' },
    // tennis · a racket · a ball
    cues: { en: [0.45, 1.6, 2.5], hi: [0.3, 0.65, 1.3], mr: [0.2, 0.6, 1.65], or: [0.3, 0.9, 1.75] },
  },
];

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => Math.round(1000 / letterHeight(font, text, Infinity, 1)) / 1000;
const widths = (word) => `${word} ${word.split('/').map(wide).join('/')}`;
const cues = ['en', 'hi', 'mr', 'or'].map((lang) => `${lang}:${STEPS.map((s) => s.cues[lang].join(' ')).join('|')}`).join(';');

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the games are played on (खेल मंच): one soft blue all round, overhead and underfoot, and nothing in it. The lesson stands one low strip of green in front of the child with a pale round of light behind it, ' +
    'and two children play six games there (app/src/builders/khelnatak.js). WRITTEN BY tools/build/sports.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: it is kept for a little shine on the letters, the balls and the cup; a bright sky washes the colours out.' },
  sun: { position: '-4 8 6.5', color: '#fff4e2', intensity: 1.3, _comment: 'To the child\'s left, in front of the green and above it: faces are in the light, and each body throws a short shadow back and to the right on the grass. A ball in the air has its shadow under it.' },
  light: { sky: '#ffffff', ground: '#e2efdc', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 7, mapSize: 2048, centre: '0 0 -2.6', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3a6a8a', strength: 0 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = {
  id: 'khelPlay', build: 'khelnatak', contact: false,
  params: {
    acts: STEPS.map((s) => s.act).join(' '),
    words: STEPS.map((s) => widths(s.word)).join('|'),
    hindi: STEPS.map((s) => s.hindi).join('|'),
    inks: STEPS.map((s) => s.ink).join(' '),
    cues,
    stand: STAND.y, page: PAGE, glow: GLOW,
  },
  position: at(0, STAND.y, STAND.z),
};
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Sports and games as a little play on a plain page (app/src/builders/khelnatak.js): a girl in red and a boy in blue on one low strip of green close to the child. They run in, wave and do two star jumps, and the six things peep up in a row. ' +
    'Then for each game the thing alone and big with its name (a bat, a football, a light badminton racket, a hockey stick, a basketball, a sturdier tennis racket with the light one pale beside it at first), which a child runs up to and takes; ' +
    'and then the game itself, side to side across the picture, each thing at its own word: the ball is bowled and hit away; kicked past the keeper into the net; a shuttlecock goes to and fro over the net; a ball is dribbled into a low goal, and at "our national game" the two hold their sticks high and a golden cup comes up between them; ' +
    'the ball is bounced, thrown up and drops through the hoop; a tennis ball goes over a low net with one bounce on each side. When each word is said, in each language, is `cues`. ' +
    'The words said are what the lesson has always said, so the clips are the old ones. Words, times and layout come from tools/build/sports.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
