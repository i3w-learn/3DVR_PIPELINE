#!/usr/bin/env node
/**
 * Lay the "open and closed" lesson out in the courtyard of a house.
 *
 *   node tools/build/openclose.js     rewrites app/lessons/math-lkg-open-close.json
 *
 * One of the LKG opposites (see tools/build/fullempty.js, which was the
 * first). "Hello kids!", then ONE gate, closed, with the word CLOSED over it,
 * and the same gate open, with the word OPEN; then a door closed and the same
 * door open, so the child sees that open and closed are not only about gates.
 *
 * The place is the courtyard of the festivals lesson
 * (app/stages/festivalyard.json). The lesson builds a wall across it, of the
 * same lengths of wall the courtyard has round it, with one gap in the
 * middle, and the gate stands in the gap: closed, nobody can walk through;
 * open, the yard beyond it is seen and the way is clear. For the door the
 * wall is built again with a gap the width of a door.
 *
 * The open gate and the open door are the closed ones with their leaves
 * swung back (tools/build/swingopen.js makes them), so the only difference
 * between the two is that one is open.
 *
 * The sentences that name the things are the lesson's old ones, word for
 * word, so they keep their recorded voice. The words are written HERE, in
 * English and Hindi (`say`); Marathi and Odia come from raw/translations/.
 * A clip is named after its step (math-lkg-open-close-s03.mp3).
 */

import fs from 'node:fs/promises';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { sameSize, write } from '../lib/opposites.js';
import { LIBRARY_FILE, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-open-close';

/** The wall across the courtyard: how far in front of the child it stands, how tall it is, and where the courtyard's own side walls are. */
const WALL = { z: -5.2, tall: 2.7, side: 9 };

/** How words hang over the gate, in the shape the lawn's plan has (app/src/builders/size-plan.js). */
const plan = {
  word: { even: { letters: 0.7, card: 0.5, gap: 0.2, lift: 0.12, widest: 3.6, back: 0 } },
  title: { y: 4.25, z: WALL.z, gap: 0.55, widest: 6.2, letters: {}, card: { y: 3.55, height: 0.5 } },
};

/** Green for open and red for closed, as a signal is. */
const COLOUR = { open: '#12a03c', closed: '#d42a20' };

const WORDS = {
  open: { word: 'OPEN', hindi: 'खुला', color: COLOUR.open, style: 'even' },
  closed: { word: 'CLOSED', hindi: 'बंद', color: COLOUR.closed, style: 'even' },
};

/** The title over the wall at the start and the end. */
const TITLE = { words: ['open', 'closed'], hindi: 'खुला और बंद' };

/**
 * The things, and how tall each stands, in metres. The gate is a little over
 * life size and the door is a house door. `face` turns each so that its front
 * is to the child; an open one is the same size as its closed one.
 */
const THINGS = {
  gate: { model: 'realwoodgate', tall: 3.2, face: 90 },
  gateOpen: { model: 'realwoodgateopen', tall: 3.2, face: 90 },
  door: { model: 'realdoor', tall: 2.55, face: 0 },
  doorOpen: { model: 'realdooropen', tall: 2.55, face: 0 },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, gate: 8000, door: 6500, bye: 9500 };

/** As for festivals: the checker counts everything placed at once and twice over, and a courtyard is known by its things. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 12,
  why:
    'The checker counts everything the lesson places at once, and twice over because the courtyard has sun shadows; a step shows one gate or one door and two lengths of wall. ' +
    'The courtyard itself is seven models (wall, house, door, garland, two trees, a pot) where a place is allowed four, as it is for the festivals lesson; the gate, the open gate and the open door make ten, and all three are small.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
sameSize(font, plan, WORDS, TITLE);
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const middle = { x: 0, z: WALL.z };

/** How wide a thing is across the child's view: turned side on (`face` 90), that is the model's depth. */
function wideOf(name) {
  const what = THINGS[name];
  const size = library[what.model];
  return (what.face === 90 ? size.depth : size.width) * (what.tall / size.height);
}

/**
 * The wall either side of a gap `gap` metres wide: two lengths of the
 * courtyard's own wall, each stretched to reach from the gap to the side wall
 * and to the height in WALL. A length of wall has a pillar at one end; the
 * left length is turned over (a stretch of less than nothing), so that there
 * is a pillar each side of the gap.
 */
function wallRound(id, gap) {
  const length = library.realyardwall;
  const long = WALL.side - gap / 2;
  return [-1, 1].map((side) => ({
    id: `${id}${side < 0 ? 'Left' : 'Right'}`, model: 'realyardwall',
    position: at(side * (gap / 2 + long / 2), 0, WALL.z),
    scale: at((side * long) / length.width, WALL.tall / length.height, 1),
  }));
}

// Everything the lesson places.
const heading = title('Title', TITLE);

// The gate: the closed one and the open one stand in the same gap, which is as wide as the closed gate.
const gateWall = wallRound('gateWall', wideOf('gate') - 0.1);
const gateClosed = thing('gateClosed', 'gate', middle);
const gateOpen = thing('gateOpen', 'gateOpen', middle);
const gateClosedWord = label('GateClosed', 'closed', gateClosed);
const gateOpenWord = label('GateOpen', 'open', { ...gateOpen, top: gateClosed.top });

// The door, in a gap of its own width.
const doorWall = wallRound('doorWall', wideOf('door') - 0.06);
const doorClosed = thing('doorClosed', 'door', middle);
const doorOpen = thing('doorOpen', 'doorOpen', middle);
// The door is lower than the wall: its word hangs over the wall, where the gate's did.
const overWall = { top: Math.max(doorClosed.top, WALL.tall) + 0.25 };
const doorClosedWord = label('DoorClosed', 'closed', { ...doorClosed, ...overWall });
const doorOpenWord = label('DoorOpen', 'open', { ...doorOpen, ...overWall });

const placed = [
  ...heading, ...gateWall, ...doorWall,
  gateClosed, ...gateClosedWord, gateOpen, ...gateOpenWord,
  doorClosed, ...doorClosedWord, doorOpen, ...doorOpenWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const show = (...groups) => ({ show: ids(groups.flat()) });

// "Hello kids!": the title over the wall, and the gate in it.
step({ en: 'Hello kids! Today we will learn open and closed.', hi: 'नमस्ते बच्चो! आज हम खुला और बंद सीखेंगे।' }, LENGTH.hello, show(heading, gateWall, gateClosed));

// The gate, closed.
step({ en: 'This gate is closed. Nobody can walk through.', hi: 'यह फाटक बंद है। कोई अंदर नहीं जा सकता।' }, LENGTH.gate, show(gateWall, gateClosed, gateClosedWord));

// The same gate, open: the yard beyond is seen through it.
step({ en: 'This gate is open. Now the way is clear.', hi: 'यह फाटक खुला है। अब रास्ता साफ़ है।' }, LENGTH.gate, show(gateWall, gateOpen, gateOpenWord));

// Another thing: a door, closed…
step({ en: 'This door is closed.', hi: 'यह दरवाज़ा बंद है।' }, LENGTH.door, show(doorWall, doorClosed, doorClosedWord));

// …and the same door, open.
step({ en: 'And this door is open.', hi: 'और यह दरवाज़ा खुला है।' }, LENGTH.door, show(doorWall, doorOpen, doorOpenWord));

// The end: the title again over the open gate, and a question that sends the child looking round.
step(
  { en: 'Open, and closed. Now look around you. What is open? What is closed?', hi: 'खुला, और बंद। अब अपने आस-पास देखो। क्या खुला है? क्या बंद है?' },
  LENGTH.bye, show(heading, gateWall, gateOpen),
);

await write(file, {
  id: old.id,
  template: 'identify',
  stage: 'festivalyard',
  // The LKG opposites run on, one lesson into the next.
  next: 'math-lkg-opposites',
  notes:
    'Open and closed in the courtyard of a house. The lesson builds a wall across the courtyard with a gap in the middle, and a real wooden gate stands in the gap. ' +
    '"Hello kids!" first, under the two words. Then the gate closed (CLOSED) and the same gate open (OPEN: the yard beyond is seen through it); then a door closed and the same door open, in a gap of its own width. ' +
    'Then the title again and a question that sends the child looking round. OPEN is always green and CLOSED always red. ' +
    'The open gate and the open door are the closed ones with their leaves swung back (tools/build/swingopen.js). The sentences that name the things are the old ones, word for word. ' +
    'Words and layout both come from tools/build/openclose.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
});
