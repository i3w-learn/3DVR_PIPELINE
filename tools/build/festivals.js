#!/usr/bin/env node
/**
 * Lay the festivals lesson out in the festival courtyard.
 *
 *   node tools/build/festivals.js     rewrites app/lessons/evs-nur-festivals.json
 *
 * The lesson is a walk through the year's festivals in the courtyard of a
 * house: "Hello kids!", then ONE festival thing at a time, the real thing,
 * with its name in the air over it, while the voice says which festival it
 * belongs to. Seven things, nine steps. There is no board: the place is a
 * real courtyard (app/stages/festivalyard.json), decorated with marigolds.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision. Steps 2 to 9 say what the
 * lesson has always said, in the same order, so the clips recorded for them
 * (evs-nur-festivals-s02.mp3 …) still belong to them; only step 1, the
 * greeting, is new. Marathi and Odia come from raw/translations/, as they do
 * for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { FESTIVAL_COLOURS, yardPlan } from '../../app/src/builders/festival-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

const plan = yardPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** How a thing comes: it drops from a little way up, so the eye is where it lands. */
const FALL = { how: 'fall', from: 1.6, duration: 0.8 };

/**
 * Nothing here spins. A flame, a tree, a kite on its string and a row of
 * bowls of powder do not turn round like a toy on a stand: each rocks a
 * little from side to side, enough to show that it is solid.
 */
const ROCK = { period: 9, swing: 18 };

/**
 * One model, grown so its longest side is `size` metres, with its foot at
 * `x y z`. `yaw` turns it round, `tilt` tips its top towards the child.
 */
function thing(id, model, size, x, y, z, { yaw = 0, tilt = 0, arrive = FALL, turn = ROCK } = {}) {
  const box = library[model];
  if (!box) throw new Error(`${model} is not in the library`);
  const k = Number(n3(size / Math.max(box.width, box.height, box.depth)));
  const made = { id, model, position: at(x, y, z), scale: at(k, k, k) };
  if (yaw || tilt) made.rotation = at(tilt, yaw, 0);
  // A tipped thing's dark patch tips up with it and stands behind it like a grey plate; one in the air has none to stand on.
  if (tilt || y > plan.stand.top) made.contact = false;
  if (arrive) made.arrive = arrive;
  if (turn) made.turn = turn;
  return made;
}

/** The chowki's own model is a small stool; it is stretched to the size the plan gives it. */
const stool = library.realchowki;
const CHOWKI = {
  id: 'chowki', model: 'realchowki',
  position: at(plan.stand.x, 0, plan.stand.z),
  scale: at(plan.stand.wide / stool.width, plan.stand.top / stool.height, plan.stand.deep / stool.depth),
};

/** On the chowki: `x` metres right of its middle and `z` metres towards the child. */
const onChowki = (id, model, size, x = 0, z = 0, more = {}) => thing(id, model, size, plan.stand.x + x, plan.stand.top, plan.stand.z + z, more);

/**
 * A rangoli on the floor, `size` metres across, with lit diyas at its
 * corners: that is how it is left on Diwali night, and a flat pattern of
 * powder throws no shadow of its own for the eye to stand it by. `corners`
 * says which: each is [right, near], 1 or -1.
 */
function rangoliWithDiyas(id, size, x, z, corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  const reach = size * 0.41;
  const still = { arrive: 'pop', turn: null };
  return [
    // The powder is flat on the floor and has no shadow to throw.
    { ...thing(id, 'realrangoli', size, x, plan.floor.y, z, still), castShadow: false },
    ...corners.map(([right, near], i) =>
      thing(`${id}Diya${i + 1}`, 'realdiyaone', size / 6, x + right * reach, plan.floor.y, z + near * reach, { ...still, yaw: 90 * i })),
  ];
}

/**
 * The seven festival things, in the order the lesson has always said them.
 *
 * `put` is everything the step shows besides the name; `chowki` says whether
 * the chowki is brought out for it. Each thing is far bigger than life, so
 * that a diya can be seen from a school bench.
 */
const THINGS = [
  {
    id: 'diya', word: ['DIYA'], hindi: 'दीया', chowki: true,
    say: { en: 'Diwali is the festival of lights. We light diyas.', hi: 'दिवाली रोशनी का त्योहार है। हम दीये जलाते हैं।' },
    // Three lit clay diyas.
    put: () => [onChowki('diya', 'realdiya', 1.6, 0, 0, { yaw: 90 })],
  },
  {
    id: 'rangoli', word: ['RANGOLI'], hindi: 'रंगोली', chowki: false,
    say: { en: 'And we make a rangoli on the floor.', hi: 'और आँगन में रंगोली बनाते हैं।' },
    // The rangoli lies on the floor, as a rangoli does, with a lit diya at each corner: that is how it is
    // left on Diwali night, and a flat pattern of powder throws no shadow of its own for the eye to stand it by.
    put: () => rangoliWithDiyas('rangoli', 3, plan.floor.x, plan.floor.z),
  },
  {
    id: 'kite', word: ['KITE'], hindi: 'पतंग', chowki: false,
    say: { en: 'On Makar Sankranti we fly kites.', hi: 'मकर संक्रांति पर हम पतंग उड़ाते हैं।' },
    // In the air, tipped back the way a kite leans on the wind, its tail trailing. Its shadow is on the floor behind it.
    put: () => [thing('kite', 'realkite', 2.7, plan.stand.x, 1.0, plan.stand.z, { tilt: 70, arrive: { how: 'fall', from: 2.4, duration: 1.1 }, turn: { period: 7, swing: 16 } })],
  },
  {
    id: 'colours', word: ['COLOURS'], hindi: 'रंग', chowki: true,
    say: { en: 'Holi is the festival of colours. We put gulal on one another.', hi: 'होली रंगों का त्योहार है। हम एक-दूसरे को गुलाल लगाते हैं।' },
    // Five bowls of gulal in a row.
    put: () => [onChowki('gulal', 'realgulal', 1.78, 0, 0.1, { tilt: 18 })],
  },
  {
    id: 'tree', word: ['CHRISTMAS', 'TREE'], hindi: 'क्रिसमस ट्री', chowki: false,
    say: { en: 'At Christmas we decorate a Christmas tree…', hi: 'क्रिसमस पर हम क्रिसमस ट्री सजाते हैं…' },
    // The tree stands on the floor: it is the one thing here taller than a child.
    put: () => [thing('xmastree', 'realxmastree', 2.55, plan.stand.x, 0, plan.stand.z, { turn: { period: 11, swing: 26 } })],
  },
  {
    id: 'gifts', word: ['GIFTS'], hindi: 'उपहार', chowki: true,
    say: { en: '…and we give each other gifts.', hi: '…और एक-दूसरे को उपहार देते हैं।' },
    // Three wrapped boxes: a red one, and a blue and an orange one.
    put: () => [
      onChowki('giftRed', 'realgift', 0.98, -0.5, 0, { yaw: 20 }),
      onChowki('giftPair', 'realgiftpair', 1.25, 0.36, 0.05, { yaw: -8 }),
    ],
  },
  {
    id: 'moon', word: ['MOON'], hindi: 'चाँद', chowki: true,
    say: { en: 'At Eid we look for the moon, and we wish everyone Eid Mubarak.', hi: 'ईद पर हम चाँद देखते हैं, और सबको गले लगाकर ईद मुबारक कहते हैं।' },
    // The new moon of Eid, golden, with the lantern that is lit for it.
    put: () => [
      onChowki('crescent', 'realcrescent', 1.4, -0.32, 0, { turn: { period: 9, swing: 22 } }),
      onChowki('lantern', 'reallantern', 0.95, 0.62, 0.05, { turn: null }),
    ],
  },
];

/**
 * The step that says hello, and the step that asks the last question: the
 * lesson's title in the air, and several of the festival things together, so
 * what the child is about to be shown one by one is first seen as one
 * courtyard on a festival day.
 */
const HELLO = {
  word: ['FESTIVALS'], hindi: 'त्योहार',
  say: { en: 'Hello kids! Today we will learn about festivals.', hi: 'नमस्ते बच्चो! आज हम त्योहारों के बारे में सीखेंगे।' },
  put: () => [
    onChowki('helloGift', 'realgift', 0.78, -0.45, -0.05, { yaw: 18, turn: null }),
    onChowki('helloGulal', 'realgulal', 0.95, 0.38, 0.12, { turn: null }),
    thing('helloTree', 'realxmastree', 1.9, plan.stand.x - 2.1, 0, plan.stand.z - 0.4, { turn: null }),
    thing('helloKite', 'realkite', 1.8, plan.stand.x + 2.0, 1.55, plan.stand.z - 1.1, { tilt: 70, turn: { period: 7, swing: 16 } }),
    ...rangoliWithDiyas('helloRangoli', 1.7, plan.stand.x + 1.75, plan.stand.z + 0.75, [[-1, 1], [1, -1]]),
  ],
};
const ASK = {
  say: { en: 'Which festivals do you celebrate at your home?', hi: 'तुम्हारे घर में कौन-सा त्योहार मनाते हैं?' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, thing: 7500, ask: 7000 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places seven things and the group
 * that says hello, and shows one of them. The courtyard also needs nine
 * models where the checker allows a place four: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 9,
  why:
    'All seven festival things and the group that says hello are placed, but a step shows one of them; the checker counts them all at once, and twice over because the courtyard has sun shadows. ' +
    'Nine models stand in the courtyard (house, wall, marigold garland, mango tree, banana plant, potted plant, marigold, door, bench) where a place is allowed four: ' +
    'a courtyard is its walls and what grows and stands in it, and with four it is an empty floor. The wall and the garland are made for this lesson and are 26 KB together; all nine are under 3.2 MB.',
};

/** A word in solid letters over the thing. The letters are thick and solid; they drop in from above and then bob a little, as the letters on the letter beach do. */
function letters(id, word, height, x, color) {
  return {
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: word, height, depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING },
    position: at(x, plan.word.y, plan.word.z),
  };
}

/**
 * A name in the air: the word in solid letters, and its Hindi on a card
 * under it. The solid letters have no space, so a name of two words is two
 * words side by side, as tall as both will fit in the width a name may take,
 * with a gap of a little over half a letter between them.
 */
function sign(key, words, hindi, color) {
  const card = {
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
    position: at(plan.stand.x, plan.hindi.y, plan.hindi.z),
    arrive: 'pop',
  };
  if (words.length === 1) {
    return [letters(`word${key}`, words[0], letterHeight(font, words[0], plan.word.most, plan.word.widest), plan.stand.x, color), card];
  }
  // How wide a word is per metre of letter height: the inverse of the height at which it is exactly `unit` wide.
  const unit = 100;
  const wide = (word) => unit / letterHeight(font, word, Infinity, unit);
  const GAP = 0.6;
  const [first, second] = words;
  const height = Math.min(plan.word.most, Math.floor((plan.word.widestTwo / (wide(first) + GAP + wide(second))) * 100) / 100);
  const all = (wide(first) + GAP + wide(second)) * height;
  return [
    letters(`word${key}A`, first, height, plan.stand.x - all / 2 + (wide(first) * height) / 2, color),
    letters(`word${key}B`, second, height, plan.stand.x + all / 2 - (wide(second) * height) / 2, color),
    card,
  ];
}

const ids = (list) => list.map((made) => made.id);

const file = lessonFile('evs-nur-festivals');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const title = sign('Hello', HELLO.word, HELLO.hindi, FESTIVAL_COLOURS.hello);
const together = HELLO.put();
const objects = [CHOWKI, ...title, ...together];
const { steps, add: step } = stepsFor('evs-nur-festivals', tables, old);

// "Hello kids!": the title, and the festival things together on and round the chowki.
const group = ['chowki', ...ids(title), ...ids(together)];
step(HELLO.say, LENGTH.hello, { show: group });

for (const each of THINGS) {
  const name = sign(cap(each.id), each.word, each.hindi, FESTIVAL_COLOURS[each.id]);
  const shown = each.put();
  objects.push(...name, ...shown);

  // "Diwali is the festival of lights. We light diyas.": the one thing, and its name over it.
  step(each.say, LENGTH.thing, { show: [...(each.chowki ? ['chowki'] : []), ...ids(name), ...ids(shown)] });
}

// "Which festivals do you celebrate at your home?": all of them together again.
step(ASK.say, LENGTH.ask, { show: group });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'festivalyard',
  notes:
    'Seven festival things in the courtyard of a house, one at a time. "Hello kids!" first, over a chowki with several of them together. ' +
    'Then each alone, the real thing, with its name in the air over it in solid letters and in Hindi, while the voice says which festival it belongs to: ' +
    'lit diyas (Diwali), a rangoli on the floor, a kite in the air (Makar Sankranti), bowls of gulal (Holi), a decorated tree and wrapped gifts (Christmas), the new moon and a lantern (Eid). ' +
    'The last step asks which festivals the child keeps at home, over all of them together again. ' +
    'Everything is far bigger than life so that it can be seen from a bench. Steps 2 to 9 say what the lesson has always said, so their clips are the old ones; only the greeting is new. ' +
    'Words and layout both come from tools/build/festivals.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
