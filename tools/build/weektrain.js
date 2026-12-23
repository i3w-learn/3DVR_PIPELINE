#!/usr/bin/env node
/**
 * Lay the days of the week out as a toy train: an engine and seven coaches,
 * a day to a coach, Monday first.
 *
 *   node tools/build/weektrain.js     rewrites app/lessons/eng-lkg-days-week.json
 *                                     and app/stages/weekstudio.json
 *
 * ## What was wrong
 *
 * The lesson stood seven balloons on name boards in a row across a park lawn,
 * five metres off, with the day's name seven metres off in the sky over them.
 * The park was the picture: trees, a shelter, benches, a fence, hills. The
 * balloons were small, their boards said "Mon" and "Tue" in letters a child
 * could not read from there, and nothing happened but one more balloon. A
 * week was a row of balloons for no reason a child could give.
 *
 * ## What it is now
 *
 * A page of one warm colour (app/stages/weekstudio.json), a low white table
 * across it with a track on a strip of soft green, and a toy train
 * (app/src/builders/weektrain.js): a sunny yellow engine with a red roof and
 * a smiling driver at its window, and seven coaches, each a colour of its own
 * with its day's name in Hindi painted big on its side. The engine is no
 * colour a day has, so the seven colours are the seven days and nothing else.
 *
 * Every coach carries one small thing on its roof, so that the seven days
 * are seven little stories and not one picture seven times: a school bag on
 * Monday, a ball on Tuesday, a book on Wednesday, paints on Thursday, a drum
 * on Friday, a kite on Saturday, and on Sunday a child who waves.
 *
 *   "Hello kids! …"             the whole week, under the title, in two rows
 *                               as a toy train is put away on two shelves:
 *                               the engine is there, and the coaches pop up
 *                               one by one behind it, Monday first; then it
 *                               toots: three puffs of steam
 *   "There are seven days …"    the seven coaches hop one after another, to
 *                               be counted; then the page closes in on the
 *   "The first is Monday."      first of them: Monday's coach is in front of
 *                               the child, life-size and in full colour, and
 *                               MONDAY comes up over it
 *   "After Monday comes …"      the train rolls on by one coach. Monday's
 *                               goes calm and moves off to the left; the
 *                               next day's comes in from the right, stops in
 *                               front and swells a little, and its name
 *                               comes up over it
 *   "Monday to Sunday — …"      the page draws back to the two rows, every
 *                               coach calm; then they light and hop one
 *                               after another, from Monday to Sunday; the
 *                               engine toots, and they all hop once together
 *
 * So a day is the coach in front; "after" is the coach that comes next; and
 * the week is the whole train.
 *
 * ## The rules of the page
 *
 * Nothing is pointed at with a ring or an arrow: the coach that is meant is
 * the one in front, in colour, a little bigger than the others, with a soft
 * light on the page behind it. A word is written one way: the English in
 * solid letters facing the child, all seven days at one height, and the
 * Hindi under it (on the coach's side for a day, on a card for the title).
 * A coach far enough to one side to be cut by the edge of the teacher's
 * picture has no word on it: a cut word is not a word. Nothing moves but the
 * train, and it moves across; the child never does. The coach in front is
 * within 23 degrees to either side of straight ahead, its name within 28,
 * and the top of its name 27 degrees above the child's eyes. The whole week,
 * in two rows, has its coaches within 35 degrees to either side (the nose of
 * the engine 38, the tip of the flag 39) and the top of its title 28 degrees
 * above the child's eyes.
 *
 * ## The clock
 *
 * A coach is one thing all through the lesson, so every part is scored by
 * the seconds of the whole lesson (`clock: 'lesson'`), worked out here once
 * every step's length is known.
 *
 * ## The words
 *
 * The sentences are the ones the lesson has always said, word for word and
 * in the same order, so every clip still belongs to its step and no step is
 * shorter than it was. They are written HERE in English and Hindi; Marathi
 * and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'eng-lkg-days-week';
const STAGE = 'weekstudio';

const r3 = (v) => Math.round(v * 1000) / 1000;
/** A colour, `k` times as bright. */
const shade = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

/* ------------------------------------------------------------ the words -- */

const SAY = {
  hello: { en: 'Hello kids! Today we will learn the days of the week.', hi: 'नमस्ते बच्चो! आज हम हफ़्ते के दिनों के नाम सीखेंगे।' },
  whole: { en: 'Monday to Sunday — that is the whole week.', hi: 'सोमवार से रविवार — पूरा हफ़्ता।' },
};
const TITLE = { words: ['THE', 'WEEK'], hindi: 'हफ़्ते के सात दिन' };

/** Seven days, a colour each, in the order of the rainbow as near as seven strong colours come to it. Each is dark enough to be read as a word on a pale panel. */
const DAYS = [
  { key: 'mon', rider: 'bag', name: 'MONDAY', hindi: 'सोमवार', color: '#d8352a', say: { en: 'There are seven days in a week. The first is Monday.', hi: 'हफ़्ते में सात दिन होते हैं। पहला दिन सोमवार।' } },
  { key: 'tue', rider: 'ball', name: 'TUESDAY', hindi: 'मंगलवार', color: '#e8690c', say: { en: 'After Monday comes Tuesday.', hi: 'मंगलवार।' } },
  { key: 'wed', rider: 'book', name: 'WEDNESDAY', hindi: 'बुधवार', color: '#1f9d55', say: { en: 'After Tuesday comes Wednesday.', hi: 'बुधवार।' } },
  { key: 'thu', rider: 'paint', name: 'THURSDAY', hindi: 'गुरुवार', color: '#0c8f8f', say: { en: 'After Wednesday comes Thursday.', hi: 'गुरुवार।' } },
  { key: 'fri', rider: 'drum', name: 'FRIDAY', hindi: 'शुक्रवार', color: '#2468d8', say: { en: 'After Thursday comes Friday.', hi: 'शुक्रवार।' } },
  { key: 'sat', rider: 'kite', name: 'SATURDAY', hindi: 'शनिवार', color: '#7b3fc4', say: { en: 'After Friday comes Saturday.', hi: 'शनिवार।' } },
  { key: 'sun', rider: 'child', name: 'SUNDAY', hindi: 'रविवार', color: '#d6336c', say: { en: 'After Saturday comes Sunday.', hi: 'रविवार।' } },
];

/** How long a step lasts, in thousandths of a second, before a clip's own length is known. */
const LENGTH = { hello: 7500, first: 7000, next: 5000, whole: 7000 };

/* ---------------------------------------------------------- the colours -- */

/** The page: one warm colour all round. */
const PAGE = '#ffe9cc';
/**
 * The engine is no colour a day has, so that the seven colours are the seven
 * days and nothing else: it is a sunny yellow, the one strong colour no coach
 * wears, with a red roof on its cab and red bands. (Red all over, it would be
 * one thing with Monday's coach, which is red and comes straight after it.)
 */
const ENGINE_BODY = '#f5b61c';
const ENGINE_CAP = '#e03a2f';
const ENGINE_TRIM = '#e03a2f';
/** How far towards the page a coach is washed out while another coach's day is being said: pale, and still its own colour. */
const WASH = 0.62;
/** The card a Hindi word is written on, the same pale yellow as everywhere. */
const CARD = '#fff3b0';
/** The title's two words. */
const TITLE_COLORS = ['#d8352a', '#2468d8'];

/* ------------------------------------------------------------ the track -- */

/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0 };
/** The table and its track: how high its top is, and how far off the middle of the track is. */
const TABLE = { top: 0.36, z: -2.5, deep: 1.15, length: 48 };
/** How high the top of the rails is over what the track lies on, life-size (RAIL_TOP in app/src/builders/weektrain.js). */
const RAIL_TOP = 0.06;
/** The top of the rails of the life-size track on the table. */
const RAIL = TABLE.top + RAIL_TOP;
/** A coach and the engine, as the builder draws them (COACH and ENGINE in app/src/builders/weektrain.js). */
const COACH = { long: 1.5, tall: 0.78, floor: 0.2, roof: 0.11 };
const ENGINE = { long: 1.62 };
/** From the middle of one coach to the middle of the next, and from the engine to the first coach. */
const COUPLING = 0.34;
const PITCH = COACH.long + COUPLING;
const ENGINE_GAP = ENGINE.long / 2 + COACH.long / 2 + COUPLING;
/** How much bigger the coach in front is drawn. */
const SWELL = 1.12;
/** How high the tallest rider stands over a coach's roof, life-size (RIDER_TALL in app/src/builders/weektrain.js). */
const RIDER_TALL = 0.42;
/** From the rails to the ridge of a coach's roof, life-size. */
const COACH_HIGH = COACH.floor + COACH.tall + 0.03 + COACH.roof;
const TINY = 0.001;

/**
 * The whole train seen at once.
 *
 * Eight things in one row are either too small to read or wider than a child
 * can see without turning: at any size at which the names on the coaches can
 * be read, one row of them is more than fifty degrees to either side. So the
 * whole week stands in two rows, as a toy train is put away on two shelves,
 * and is read as a page is: the engine, Monday, Tuesday, Wednesday on the
 * shelf; Thursday, Friday, Saturday, Sunday on the table under it. Each row
 * is within 36 degrees to either side, and a name on a coach is about 28
 * pixels high in the teacher's picture (it was 12).
 */
const SMALL = 0.52;
/** In the small rows the coaches stand a little closer together than a real coupling lets them: the gap between two of them, life-size. */
const TIGHT = 0.2;
/** The shelf the upper row stands on: how thick its board is, life-size, and its top, just clear of what rides on the roofs of the lower row. */
const SHELF = { thick: 0.12 };
SHELF.top = Math.ceil((TABLE.top + (RAIL_TOP + COACH_HIGH + RIDER_TALL) * SMALL + 0.02 + SHELF.thick * SMALL) * 100) / 100;
const ROWS = [
  { top: SHELF.top, pieces: ['engine', 'mon', 'tue', 'wed'] },
  { top: TABLE.top, pieces: ['thu', 'fri', 'sat', 'sun'] },
];
/** Where each piece stands in the small rows: each row in the middle of the page. */
const HOME = {};
for (const row of ROWS) {
  let cursor = 0;
  const laid = row.pieces.map((key) => {
    const long = key === 'engine' ? ENGINE.long : COACH.long;
    const middle = cursor + long / 2;
    cursor += long + TIGHT;
    return { key, middle };
  });
  const length = cursor - TIGHT;
  row.length = length;
  for (const { key, middle } of laid) HOME[key] = { x: SMALL * (middle - length / 2), y: row.top + RAIL_TOP * SMALL, size: SMALL, upper: row.top !== TABLE.top };
}
/** How far to one side, in metres, a small piece is out of the picture: where a row goes to, and comes from. */
const AWAY = 6.6;

/** Where each piece is along the train, the engine's middle being 0: the engine, then the seven coaches behind it. */
const ALONG = { engine: 0, coach: (i) => ENGINE_GAP + i * PITCH };

/* ------------------------------------------------------------ the steps -- */

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);

const hello = { show: [] };
step(SAY.hello, LENGTH.hello, hello);
for (const [i, day] of DAYS.entries()) {
  day.show = [];
  day.step = steps.length;
  step(day.say, i === 0 ? LENGTH.first : LENGTH.next, { show: day.show });
}
const whole = { show: [] };
const WHOLE = steps.length;
step(SAY.whole, LENGTH.whole, whole);

/** The second of the lesson at which each step begins, and the second at which the lesson ends. */
const starts = steps.map((_, i) => steps.slice(0, i).reduce((sum, made) => sum + made.duration, 0) / 1000);
const ends = steps.reduce((sum, made) => sum + made.duration, 0) / 1000;
const FOREVER = ends + 3600;

/* ----------------------------------------------------------- the clock -- */

/**
 * When things happen, in seconds.
 *
 * The whole train comes in already moving as the lesson begins (it set off
 * out of sight to the right, `setOff` seconds before) and has stopped
 * `stops` seconds in. It toots once every language has finished its hello.
 */
const HELLO = { first: 0.55, every: 0.4, pop: 0.2, settle: 0.14, over: 1.14, toots: 6.4 };
/** "There are seven days": each coach hops in its turn. Then the page closes in on Monday's. */
const COUNT = { first: 0.25, every: 0.28, hop: 0.06, lasts: 0.26 };
const CLOSE = { from: 2.4, to: 3.8, off: 0.6 };
/** "After Monday comes Tuesday": the train waits `wait` seconds, while Monday's coach settles, and has rolled on by one coach `there` seconds into the step. */
const ROLL = { wait: 0.15, there: 1.25 };
/** How long the coach in front takes to swell once it has stopped, and to settle again as the next step begins. */
const GROW = { after: 0.05, up: 0.36, down: 0.2 };
/** How long after its coach has stopped a day's name comes up over it. */
const NAME = { after: 0.12, up: 0.3, settle: 0.16, over: 1.08 };
/**
 * "The whole week": the page draws back to the two rows, every coach calm;
 * the title comes up; then the coaches light and hop one after another, from
 * Monday to Sunday, across the shelf and then the table; and the engine
 * toots. The voice says "Monday to Sunday" in its first second and a quarter,
 * in every language, while the page is still drawing back; the coaches light
 * through what it says next ("that is the whole week": till 2.1 s in Hindi,
 * 3.0 in English, 3.4 in Marathi, 3.7 in Odia), and the toot waits for the
 * longest of them to finish.
 */
const BACK = { from: 0.1, to: 1.05, in: 1.3, title: 0.75, first: 1.45, every: 0.3, hop: 0.07, lasts: 0.26, lit: 0.08, toots: 4.2, cheer: 4.6 };

/** The lesson second at which each day's coach has stopped in front, and at which it stops being the one. */
DAYS.forEach((day, i) => {
  const begins = starts[day.step];
  day.arrives = begins + (i === 0 ? CLOSE.to : ROLL.there);
  day.leaves = i + 1 < DAYS.length ? starts[DAYS[i + 1].step] : starts[WHOLE];
});

/* ------------------------------------------------------------ the train -- */

/** Where a piece `along` the train is on the life-size track, with coach `front` in front of the child. */
const big = (along, front) => ({ x: along - ALONG.coach(front), y: RAIL, size: 1 });

/**
 * The places of one piece, all through the lesson, as `perform` reads them.
 * It is at rest at every one, so between two that are the same it stands
 * still, and all the pieces of the train move as one.
 */
function pathOf(id, along, coach = -1) {
  /** Second → place. A later note for the same second (a hop, a swell) is laid over the first. */
  const keys = new Map();
  const key = (t, place, more = {}) => {
    const second = r3(t);
    keys.set(second, { ...keys.get(second), t: second, at: [r3(place.x), r3(place.y), TABLE.z], yaw: 0, size: more.size ?? r3(place.size * (more.swell ?? 1)), stop: true, ...(more.arc ? { arc: more.arc } : {}) });
  };
  const hop = (t, place, lasts, high) => { key(t, place, { arc: high }); key(t + lasts, place); };
  const here = HOME[id];

  // The engine is there as the lesson begins. The coaches come one by one, Monday first: each pops up in its place.
  if (coach < 0) {
    key(-60, here);
    hop(HELLO.toots, here, 0.32, 0.03);
  } else {
    const comes = HELLO.first + coach * HELLO.every;
    key(-60, here, { size: TINY });
    key(comes, here, { size: TINY });
    key(comes + HELLO.pop, here, { swell: HELLO.over });
    key(comes + HELLO.pop + HELLO.settle, here);
  }

  // The coaches are counted; then the page closes in on Monday's. The upper row (the engine, Monday, Tuesday,
  // Wednesday) comes down to the table and forward, life-size; the lower row rolls off to the right first, out of
  // the picture, which is where the rest of a life-size train is.
  const first = starts[DAYS[0].step];
  if (coach >= 0) hop(first + COUNT.first + coach * COUNT.every, here, COUNT.lasts, COUNT.hop);
  key(first + CLOSE.from, here);
  if (!here.upper) key(first + CLOSE.from + CLOSE.off, { ...here, x: here.x + AWAY });
  key(first + CLOSE.to, big(along, 0));

  // It rolls on by one coach for each day after that.
  for (let k = 1; k < DAYS.length; k += 1) {
    const begins = starts[DAYS[k].step];
    key(begins + ROLL.wait, big(along, k - 1));
    key(begins + ROLL.there, big(along, k));
  }

  // The coach in front swells a little once it has stopped, and settles as the next step begins.
  if (coach >= 0) {
    const day = DAYS[coach], front = big(along, coach);
    key(day.arrives + GROW.after, front);
    key(day.arrives + GROW.after + GROW.up, front, { swell: SWELL });
    key(day.leaves, front, { swell: SWELL });
    key(day.leaves + GROW.down, front);
  }

  // The page draws back to the two rows: the lower row (Thursday to Sunday, the coaches in sight) goes back and
  // down to its place; the engine brings the upper row in along the shelf, from the left, where the front of a
  // life-size train is. Then the coaches hop in their order; the engine toots; and they all hop once, together.
  const last = starts[WHOLE];
  key(last + BACK.from, big(along, DAYS.length - 1));
  if (here.upper) key(last + BACK.from + 0.3, { ...here, x: here.x - AWAY });
  key(last + (here.upper ? BACK.in : BACK.to), here);
  if (coach >= 0) {
    hop(last + BACK.first + coach * BACK.every, here, BACK.lasts, BACK.hop);
    hop(last + BACK.cheer, here, 0.3, 0.06);
  } else hop(last + BACK.toots, here, 0.32, 0.03);
  key(FOREVER, here);

  return [...keys.values()].sort((a, b) => a.t - b.t);
}

/** Pairs of seconds, as the builder reads them. */
const windows = (pairs) => pairs.map(([from, to]) => `${r3(from)},${r3(to)}`).join(',');

const piece = (id, params, track) => ({
  id, build: 'weektrain', contact: false,
  params: { page: PAGE, wash: WASH, ...params },
  position: at(...track[0].at), scale: at(1, 1, 1),
  perform: { clock: 'lesson', exact: true, path: track },
});

const closes = starts[DAYS[0].step] + CLOSE.from;
const drawsBack = starts[WHOLE] + BACK.from;

const engine = piece('engine', {
  kind: 'engine', color: ENGINE_BODY, cap: ENGINE_CAP, trim: ENGINE_TRIM, driver: true,
  // In colour while the whole train is seen; calm, as every coach but one is, while the days are said.
  bright: windows([[-60, closes], [drawsBack, FOREVER]]),
  toots: [HELLO.toots, starts[WHOLE] + BACK.toots].map(r3).join(','),
}, pathOf('engine', ALONG.engine));
engine.sound = 'trainhorn.mp3';
engine.perform.calls = HELLO.toots;

const coaches = DAYS.map((day, i) => piece(day.key, {
  kind: 'coach', word: day.hindi, fit: DAYS.map((one) => one.hindi).join(','), color: day.color, rider: day.rider, fade: 0.3,
  ...(i === DAYS.length - 1 ? { flag: true } : {}),
  // In colour while the whole train is first seen, and all through the step that says its day. At the end every
  // coach is calm as the page draws back, and lights in its turn, from Monday to Sunday, and stays lit.
  bright: windows([
    [-60, i === 0 ? day.leaves : closes],
    ...(i === 0 ? [] : [[starts[day.step], i === DAYS.length - 1 ? drawsBack : day.leaves]]),
    [starts[WHOLE] + BACK.first + i * BACK.every - BACK.lit, FOREVER],
  ]),
}, pathOf(day.key, ALONG.coach(i), i)));

/** The track lies on the table and is drawn at the size of the train: small under the lower row, life-size under the coach in front. */
const sized = (top, pairs) => pairs.map(([t, size]) => ({ t: r3(t), at: [0, top, TABLE.z], yaw: 0, size, stop: true }));
const track = {
  id: 'track', build: 'weektrack', contact: false, castShadow: false,
  params: { length: 44 },
  position: at(0, TABLE.top, TABLE.z), scale: at(1, 1, 1),
  perform: {
    clock: 'lesson', exact: true,
    path: sized(TABLE.top, [[-60, SMALL], [closes, SMALL], [starts[DAYS[0].step] + CLOSE.to, 1], [drawsBack, 1], [starts[WHOLE] + BACK.to, SMALL], [FOREVER, SMALL]]),
    // The engine's second toot, at the end: a thing has one moment at which it makes its noise, and the engine's is in the first step.
    calls: r3(starts[WHOLE] + BACK.toots),
  },
  sound: 'trainhorn.mp3',
};
/** The shelf the upper row stands on, with a track of its own. It is there only while the whole train is seen. */
const shelf = {
  id: 'shelf', build: 'weektrack', contact: false, castShadow: false,
  params: { length: r3(ROWS[0].length + 0.5), plank: true, thick: SHELF.thick, stops: true },
  position: at(0, SHELF.top, TABLE.z), scale: at(1, 1, 1),
  perform: {
    clock: 'lesson', exact: true,
    path: sized(SHELF.top, [[-60, SMALL], [closes, SMALL], [closes + 0.45, TINY], [drawsBack + 0.2, TINY], [starts[WHOLE] + BACK.to - 0.15, SMALL], [FOREVER, SMALL]]),
  },
};

/** The soft light on the page behind the coach in front. */
const GLOW = { y: RAIL + 0.92, z: TABLE.z - 1.1, radius: 2.0 };
const glow = {
  id: 'glow', build: 'weekglow', contact: false, castShadow: false,
  params: { radius: GLOW.radius, bright: windows([[starts[DAYS[0].step] + CLOSE.to - 0.4, drawsBack - 0.3]]) },
  position: at(0, GLOW.y, GLOW.z),
};

/* ------------------------------------------------------------ the names -- */

/** The top of the coach in front, swollen, and of what rides on its roof. */
const ROOF = RAIL + COACH_HIGH * SWELL;
const RIDER_TOP = ROOF + RIDER_TALL * SWELL;
/**
 * A day's name stands over its coach, clear of what rides on the roof: how
 * tall its letters are at most, how wide the longest name may be, and how
 * far over the rider. Every day's letters are one height: the height at
 * which the longest name, WEDNESDAY, is as wide as it may be.
 */
const OVER = { most: 0.38, widest: 2.6, gap: 0.08, depth: 0.14, ink: 0.86 };
const NAME_HIGH = Math.min(...DAYS.map((day) => letterHeight(font, day.name, OVER.most, OVER.widest)));

/** Solid letters facing the child. They come up out of nothing `comes` seconds into their step. */
const letters = (id, word, color, height, x, y, z, comes) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: word, height, depth: r3(height * OVER.depth), drop: 0, color, float: false, shadow: false, spacing: SPACING },
  position: at(x, y, z),
  ...(comes === undefined ? {} : { perform: { exact: true, path: comes } }),
});
const rise = (comes, x, y, z) => [[0, TINY], [comes, TINY], [comes + NAME.up, NAME.over], [comes + NAME.up + NAME.settle, 1]]
  .map(([t, size]) => ({ t: r3(t), at: [x, y, z], yaw: 0, size, stop: true }));

const names = DAYS.map((day, i) => {
  const comes = (i === 0 ? CLOSE.to : ROLL.there) + GROW.after + NAME.after;
  const y = r3(RIDER_TOP + OVER.gap);
  return letters(`${day.key}Name`, day.name, shade(day.color, OVER.ink), NAME_HIGH, 0, y, TABLE.z, rise(comes, 0, y, TABLE.z));
});

/* ------------------------------------------------------------ the title -- */

/** The title stands over the small train: its letters, and the Hindi on a card under them. */
const HEAD = { z: TABLE.z - 0.35, foot: 2.53, most: 0.23, gap: 0.2, card: { foot: 2.27, tall: 0.22 } };
/**
 * The title is seen in the first step and the last. In the first it is there
 * from the beginning; in the last it comes up once the page has drawn back
 * far enough to leave it room.
 */
const titleSize = [[-60, 1], [starts[1], 1], [starts[1] + 0.5, TINY], [starts[WHOLE] + BACK.title, TINY], [starts[WHOLE] + BACK.title + NAME.up, NAME.over], [starts[WHOLE] + BACK.title + NAME.up + NAME.settle, 1], [FOREVER, 1]];
const titled = (x, y, z) => ({ clock: 'lesson', exact: true, path: titleSize.map(([t, size]) => ({ t: r3(t), at: [x, y, z], yaw: 0, size, stop: true })) });

const wide = (word, height) => {
  const em = [...word].reduce((sum, c) => sum + font.glyphs[c].advance / font.unitsPerEm, 0) + SPACING * (word.length - 1);
  return (height * em) / 0.714;
};
const widths = TITLE.words.map((word) => wide(word, HEAD.most));
let left = -(widths.reduce((sum, w) => sum + w, 0) + HEAD.gap * (widths.length - 1)) / 2;
const heading = TITLE.words.map((word, i) => {
  const middle = r3(left + widths[i] / 2);
  left += widths[i] + HEAD.gap;
  const made = letters(`title${i + 1}`, word, TITLE_COLORS[i], HEAD.most, middle, HEAD.foot, HEAD.z);
  made.perform = titled(middle, HEAD.foot, HEAD.z);
  return made;
});
heading.push({
  id: 'titleHindi', build: 'glyph', contact: false, castShadow: false,
  params: { char: TITLE.hindi, height: HEAD.card.tall, card: CARD },
  position: at(0, HEAD.card.foot, HEAD.z + 0.02),
  perform: titled(0, HEAD.card.foot, HEAD.z + 0.02),
});

/* ------------------------------------------------- what each step shows -- */

const train = ['track', 'engine', ...coaches.map((coach) => coach.id)];
hello.show.push(...train, 'shelf', ...heading.map((one) => one.id));
DAYS.forEach((day, i) => day.show.push(...train, ...(i === 0 ? ['shelf'] : []), 'glow', names[i].id));
whole.show.push(...train, 'shelf', 'glow', ...heading.map((one) => one.id));

const objects = [track, shelf, engine, ...coaches, glow, ...names, ...heading];

/* ------------------------------------------------------------- the page -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the days of the week are taught on (tools/build/weektrain.js): one warm colour all round, overhead and underfoot, and across it a low white table. ' +
    'The lesson lays a toy track on the table and runs the train of the week along it: a day to a coach. It was the park lawn, where seven balloons stood small in a row among trees and benches. ' +
    'Written by tools/build/weektrain.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-5 9 8', color: '#fff4e2', intensity: 2.1,
    _comment: 'To the left of the child and behind them: the side of the train the child sees is in the light, and its shadow falls back and to the right, onto the table.',
  },
  light: { sky: '#fff7ec', ground: '#ffd9ae', intensity: 0.45 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: at(0, 0, TABLE.z), contact: 0.3, _comment: 'The train is the only thing that throws a shadow, and the part of it the child looks at is a few metres wide.' },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a4a1c', strength: 0.35 } },
    { build: 'weektable', position: at(0, 0, TABLE.z), contact: false, params: { length: TABLE.length, top: TABLE.top, deep: TABLE.deep } },
  ],
};

const NOTES =
  'The days of the week as a toy train on a plain warm page: a sunny yellow engine with a red roof and a smiling driver, and seven coaches, each a colour of its own with its day\'s name in Hindi painted big on its side and one small thing on its roof (a school bag, a ball, a book, paints, a drum, a kite, a child who waves). ' +
  '"Hello kids!": the whole week stands in two rows under the title, as a toy train is put away on two shelves: the coaches pop up one by one behind the engine, and it toots. "There are seven days": the coaches hop one by one, then the page closes in on the first, and Monday\'s coach is in front of the child, life-size, with MONDAY over it. ' +
  'For each day after that the train rolls on by one coach: the day that was said goes calm and moves off to the left, the next comes in from the right, stops in front and swells a little, and its name comes up. ' +
  'At the end the page draws back to the two rows; the coaches light and hop in order, from Monday to Sunday; the engine toots and they all hop together. Nothing is ringed or pointed at: the coach that is meant is the one in front, in colour, with the others washed pale. ' +
  'The sentences are the old lesson\'s, word for word. Words, layout and timing all come from tools/build/weektrain.js: change them there.';

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes: NOTES,
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps, ${ends} s`);
