#!/usr/bin/env node
/**
 * Lay the "sports equipment" lesson out on the playing ground.
 *
 *   node tools/build/sports.js     rewrites app/lessons/gk-lkg-sports-equipment.json
 *
 * The place is app/stages/sportsground.json: a maidan of mown grass with a
 * pitch of pale rolled earth down the middle, trees, a pavilion and benches.
 * "Hello kids!", then for each of six games ONE thing alone on the pitch
 * with its name over it ("This is a bat."), and after it the other thing of
 * the game comes up beside it, under the name of the game ("Cricket is
 * played with a bat and a ball."): CRICKET, BADMINTON, HOCKEY, TENNIS. The
 * first thing does not move between the two steps. Football and
 * basketball name the goal and the hoop instead, because that is what their
 * sentences are about, and a real goal and a real hoop stand on the ground
 * for them.
 *
 * Everything is shown far larger than life and stood on end: a racket lying
 * on the grass four metres off is a line, and a shuttlecock at its real size
 * is a speck.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every sentence after the greeting is the one
 * the lesson always had, in the same order, so only the greeting is recorded
 * again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPORT_COLOURS, groundPlan } from '../../app/src/builders/sports-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-sports-equipment';
const plan = groundPlan();

/** Every word hung in the air. A thing and its game are written in one colour. */
const WORDS = {
  sports: { word: 'SPORTS', hindi: 'खेल', color: SPORT_COLOURS.title, style: 'name' },
  bat: { word: 'BAT', hindi: 'बल्ला', color: SPORT_COLOURS.cricket, style: 'name' },
  cricket: { word: 'CRICKET', hindi: 'क्रिकेट', color: SPORT_COLOURS.cricket, style: 'name' },
  football: { word: 'FOOTBALL', hindi: 'फ़ुटबॉल', color: SPORT_COLOURS.football, style: 'name' },
  goal: { word: 'GOAL', hindi: 'गोल', color: SPORT_COLOURS.football, style: 'far' },
  racket: { word: 'RACKET', hindi: 'रैकेट', color: SPORT_COLOURS.badminton, style: 'name' },
  badminton: { word: 'BADMINTON', hindi: 'बैडमिंटन', color: SPORT_COLOURS.badminton, style: 'name' },
  stick: { word: 'HOCKEY STICK', hindi: 'हॉकी स्टिक', color: SPORT_COLOURS.hockey, style: 'name' },
  hockey: { word: 'HOCKEY', hindi: 'हॉकी', color: SPORT_COLOURS.hockey, style: 'name' },
  basketball: { word: 'BASKETBALL', hindi: 'बास्केटबॉल', color: SPORT_COLOURS.basketball, style: 'name' },
  hoop: { word: 'HOOP', hindi: 'बास्केट', color: SPORT_COLOURS.basketball, style: 'far' },
  tennisRacket: { word: 'RACKET', hindi: 'रैकेट', color: SPORT_COLOURS.tennis, style: 'name' },
  tennis: { word: 'TENNIS', hindi: 'टेनिस', color: SPORT_COLOURS.tennis, style: 'name' },
};

/** A ball turns right round, slowly; a thing with a flat face (a racket, a bat) rocks to each side, so its face never leaves the child. */
const SPIN = { period: 16 };
const ROCK = { period: 10, swing: 32 };

/**
 * The things, and how tall each stands on the pitch (`tall`, in metres).
 * A bat is 1.9 m here and 0.9 m in the hand: everything is about twice
 * life size, and the small balls and the shuttlecock about seven times,
 * or they could not be seen from where the child stands.
 *
 * `lies` is for a thing that lies flat in its file (a racket, a stick): it
 * is tipped up on end by that many degrees, and `tall` is then its length.
 * `face` turns a thing about the upright.
 */
const THINGS = {
  bat: { model: 'realcricketbat', tall: 1.9, turn: ROCK },
  cricketBall: { model: 'realcricketball', tall: 0.5, turn: SPIN },
  wicket: { model: 'realwicket', tall: 1.45 },
  football: { model: 'realsoccerball', tall: 0.95, turn: SPIN },
  goal: { model: 'realgoalpost', tall: 2.6, face: 90 },
  racket: { model: 'realbadminton', tall: 1.9, lies: -90, turn: ROCK },
  shuttle: { model: 'realshuttle', tall: 0.65, turn: SPIN },
  stick: { model: 'realhockeystick', tall: 1.9, lies: -90, turn: ROCK },
  hockeyBall: { model: 'realhockeyball', tall: 0.5, turn: SPIN },
  basketball: { model: 'realbasketball', tall: 0.95, turn: SPIN },
  hoop: { model: 'realhoopstand', tall: 3.0 },
  tennisRacket: { model: 'realracket', tall: 1.9, lies: -90, turn: ROCK },
  tennisBall: { model: 'realtennisball', tall: 0.5, turn: SPIN },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 11000, thing: 6000, game: 8500, national: 9000 };

/** The checker counts everything placed, twice over for the sun shadows; a step shows three things at most. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 170,
  distinctProps: 6,
  why:
    'The checker counts everything the lesson places at once, and twice over because the ground has sun shadows; a step shows two or three of the things. ' +
    'The bats, balls and rackets are scans of real ones, 6,000 to 9,000 triangles each. ' +
    'Six models stand round the ground (mango tree, big old tree, fence, bench, pavilion and the far trees) where a place is allowed four: a playing ground with nothing round it is a field.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: {} });

/**
 * One thing stood on the pitch at `spot` ({ x, z }), `tall` metres high. The
 * object carries `top` for the label that hangs over it; `strip()` takes
 * that off again before the lesson is written.
 */
function stood(id, name, spot, more = {}) {
  const what = THINGS[name];
  const size = library[what.model];
  if (!size) throw new Error(`${what.model} is not in the library`);
  const grown = Math.round((what.tall / (what.lies ? size.depth : size.height)) * 100) / 100;
  // A thing tipped up on end turns about the middle of its length, so it is lifted by half of it.
  const foot = what.lies ? (size.depth * grown) / 2 : 0;
  return {
    id, model: what.model,
    position: at(spot.x, foot, spot.z),
    rotation: `${what.lies ?? 0} ${what.face ?? 0} 0`,
    scale: at(grown, grown, grown),
    arrive: 'pop',
    turn: what.turn,
    top: what.tall,
    ...more,
  };
}

/**
 * A name of two words ("HOCKEY STICK"): the letters have no space among
 * them, so the two words are two sets of letters side by side on one line,
 * with the Hindi card under both.
 */
function twoWords(id, which, over) {
  const word = WORDS[which];
  const style = plan.word[word.style];
  const parts = word.word.split(' ');
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.45;
  const perMetre = parts.reduce((sum, text) => sum + wide(text), 0) + GAP * (parts.length - 1);
  const height = Math.min(style.letters, Math.floor((style.widest / perMetre) * 100) / 100);
  const [x, , z] = over.position.split(' ').map(Number);
  const cardFoot = over.top + style.gap;
  let left = x - (perMetre * height) / 2;
  const letters = parts.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${id}${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: Math.round(height * 30) / 100, drop: 3, color: word.color, float: true, shadow: false, spacing: SPACING },
      position: at(middle, cardFoot + style.card + style.lift, z - style.back),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${id}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: word.hindi, height: style.card, card: '#fff3b0' },
      position: at(x, cardFoot, z - style.back),
      arrive: 'pop',
    },
  ];
}

/** A word hung over the middle of two things, at the height of the taller. */
const over = (x, z, top) => ({ position: at(x, 0, z), top });

const { alone, beside } = plan;

// "Hello kids!": the title, and four of the things in a row across the pitch.
const heading = title('Title', { words: ['sports'], hindi: 'खेल' });
const hello = [
  stood('helloBat', 'bat', { x: -1.55, z: -4.3 }, { turn: undefined }),
  stood('helloFootball', 'football', { x: -0.5, z: -3.7 }, { turn: undefined }),
  stood('helloBasketball', 'basketball', { x: 0.55, z: -3.7 }, { turn: undefined }),
  stood('helloRacket', 'tennisRacket', { x: 1.55, z: -4.3 }, { turn: undefined }),
];

// Cricket: the bat alone; then the ball comes up beside it, and the stumps behind.
const bat = stood('bat', 'bat', alone);
const cricketBall = stood('cricketBall', 'cricketBall', beside);
const wicket = stood('wicket', 'wicket', { x: -0.75, z: -5.2 });

// Football: the ball alone; then the goal comes up behind it.
const football = stood('football', 'football', alone);
const goal = stood('goal', 'goal', { x: 0, z: -6.6 });

// Badminton: the racket alone; then the shuttlecock comes up beside it.
const racket = stood('racket', 'racket', alone);
const shuttle = stood('shuttle', 'shuttle', beside);

// Hockey: the stick alone; then the ball comes up beside it.
const stick = stood('stick', 'stick', alone);
const hockeyBall = stood('hockeyBall', 'hockeyBall', beside);

// Basketball: the ball alone; then the hoop comes up behind it.
const basketball = stood('basketball', 'basketball', alone);
const hoop = stood('hoop', 'hoop', { x: 0.95, z: -5.6 });

// Tennis: the racket alone; then the ball comes up beside it.
const tennisRacket = stood('tennisRacket', 'tennisRacket', alone);
const tennisBall = stood('tennisBall', 'tennisBall', beside);

/**
 * A ball is low, and a word hung just over it would have the far trees
 * behind its letters: it hangs higher, where the sky is behind them.
 */
const raised = (ball) => ({ ...ball, top: 1.5 });

/** The name of a game hangs over the middle of its two things, at the height of the taller. */
const between = (a, b) => over(beside.x / 2, alone.z, Math.max(a.top, b.top));

/**
 * The six games in the order the lesson says them: the one thing and its
 * word, then what comes up beside it and the word for the two together. The
 * first thing does not move between the two steps.
 */
const GAMES = [
  {
    one: [bat], oneWord: label('Bat', 'bat', bat),
    all: [bat, cricketBall, wicket], allWord: label('Cricket', 'cricket', between(bat, cricketBall)),
    is: { en: 'This is a bat.', hi: 'यह बल्ला है।' },
    played: { en: 'Cricket is played with a bat and a ball.', hi: 'क्रिकेट बल्ले और गेंद से खेलते हैं।' },
  },
  {
    one: [football], oneWord: label('Football', 'football', raised(football)),
    all: [goal, football], allWord: label('Goal', 'goal', goal),
    is: { en: 'This is a football.', hi: 'यह फ़ुटबॉल है।' },
    played: { en: 'In football we kick the ball into the goal.', hi: 'फ़ुटबॉल को पैर से मारकर गोल में डालते हैं।' },
  },
  {
    one: [racket], oneWord: label('Racket', 'racket', racket),
    all: [racket, shuttle], allWord: label('Badminton', 'badminton', between(racket, shuttle)),
    is: { en: 'This is a racket.', hi: 'यह रैकेट है।' },
    played: { en: 'Badminton is played with a racket and a shuttlecock.', hi: 'बैडमिंटन रैकेट और शटलकॉक से खेलते हैं।' },
  },
  {
    one: [stick], oneWord: twoWords('Stick', 'stick', stick),
    all: [stick, hockeyBall], allWord: label('Hockey', 'hockey', between(stick, hockeyBall)),
    is: { en: 'This is a hockey stick.', hi: 'यह हॉकी स्टिक है।' },
    played: { en: 'Hockey is played with a stick and a ball. Hockey is our national game.', hi: 'हॉकी स्टिक और गेंद से खेलते हैं। हॉकी हमारा राष्ट्रीय खेल है।' },
    length: LENGTH.national,
  },
  {
    one: [basketball], oneWord: label('Basketball', 'basketball', raised(basketball)),
    all: [hoop, basketball], allWord: label('Hoop', 'hoop', hoop),
    is: { en: 'This is a basketball.', hi: 'यह बास्केटबॉल है।' },
    played: { en: 'In basketball we throw the ball up into the hoop.', hi: 'बास्केटबॉल को ऊपर बास्केट में डालते हैं।' },
  },
  {
    one: [tennisRacket], oneWord: label('TennisRacket', 'tennisRacket', tennisRacket),
    all: [tennisRacket, tennisBall], allWord: label('Tennis', 'tennis', between(tennisRacket, tennisBall)),
    is: { en: 'This is a racket.', hi: 'यह रैकेट है।' },
    played: { en: 'Tennis is played with a racket and a ball.', hi: 'टेनिस रैकेट और गेंद से खेलते हैं।' },
  },
];

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const placed = new Map();
const keep = (list) => { for (const one of list) placed.set(one.id, one); return ids(list); };

step(
  { en: 'Hello kids! Playing games keeps us fit. Every game has its own equipment.', hi: 'नमस्ते बच्चो! खेलना सेहत के लिए अच्छा है। हर खेल का अपना सामान होता है।' },
  LENGTH.hello,
  { show: keep([...heading, ...hello]) },
);
for (const game of GAMES) {
  step(game.is, LENGTH.thing, { show: keep([...game.oneWord, ...game.one]) });
  step(game.played, game.length ?? LENGTH.game, { show: keep([...game.allWord, ...game.all]) });
}

const objects = strip([...placed.values()]);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sportsground',
  notes:
    'The things six games are played with, on a playing ground with a pitch of pale earth down the middle. "Hello kids!" first, with a bat, two balls and a racket on the pitch. ' +
    'Then for each game one thing alone with its name over it in solid letters and in Hindi, and after it the things of the game together under the name of the game ' +
    '(BAT and CRICKET, RACKET and BADMINTON, HOCKEY STICK and HOCKEY, RACKET and TENNIS); football and basketball name the GOAL and the HOOP, which stand on the ground for them. ' +
    'Everything is far larger than life and stood on end, to be seen. Words and layout both come from tools/build/sports.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
