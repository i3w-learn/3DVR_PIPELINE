#!/usr/bin/env node
/**
 * Lay the "This and That" lesson out as a little play at the sea.
 *
 *   node tools/build/thisthat.js    writes app/stages/paasdoor.json
 *                                   and app/lessons/eng-ukg-this-that.json
 *
 * THIS is for a thing near us, THAT for a thing far away; THESE and THOSE
 * for many. The whole lesson is that one idea, so the page is as plain as it
 * can be: one sky, one flat calm sea out to a straight horizon, and a low
 * sandbank two metres in front of the child with one girl on it
 * (app/src/builders/paasdoor.js). She is the measure. What is near is on the
 * sand beside her and she touches it; what is far is 36 to 60 metres out on
 * the sea and she points at it:
 *
 *   1 hello        a hand on a beach ball beside her (near), then a kite far
 *                  away in the sky (far)
 *   2 This         a toy sailing boat drawn up on the sand; she pats its bow
 *   3 That         the same boat far out on the sea
 *   4 This         a red crab scuttles to her feet and snaps its claws
 *   5 That         a lighthouse far away on its rock, its lamp turning
 *   6 These        five bright shells in a row at her feet, one in her hand
 *   7 Those        four ships far off in a line on the horizon
 *   8 near, far    the crab and the shells near her; the lighthouse, the boat
 *                  and the ships far off; she waves
 *
 * The word of a step is in solid letters, with "near" or "far" under it and
 * its Hindi on a card. A near word is warm-coloured and hangs near, close to
 * the near thing; a far word is cool-coloured and hangs far out, over the far
 * thing, made so many metres tall that its letters are as big in the picture
 * as a near word's. Where things are and when they happen is in
 * app/src/builders/paasdoor-plan.js, which the play reads too.
 *
 * Words are written HERE in English and Hindi (`say`), and are what the
 * lesson has always said, in the same order, so the clips recorded for them
 * (eng-ukg-this-that-s01.mp3 …) still belong to them. Marathi and Odia come
 * from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { ACTS, BANK, FAR, NEAR, SIGNS, STAND, xAt, yAt } from '../../app/src/builders/paasdoor-plan.js';

const LESSON = 'eng-ukg-this-that';
const STAGE = 'paasdoor';

const font = await loadFont();
const tables = await loadTables();
const r3 = (n) => Math.round(n * 1000) / 1000;

/** Near words warm, far words cool. */
const WARM = { this: '#e8452c', these: '#f07a1a' };
const COOL = { that: '#1f6fd0', those: '#6a45c9' };
const CARD = '#fff3b0';

/**
 * A word and what hangs under it, as they are two metres off: the word's
 * letters, the little "near" or "far", the Hindi card, and the gaps. A sign
 * further off is made bigger by as much as it is further, so it is the same
 * size in the picture.
 */
const SIGN = { depth: 2.3, word: 0.24, help: 0.14, card: 0.18, gap: 0.045 };

/** How wide a word is for each metre its letters are tall. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/**
 * A sign: `words` side by side in solid letters (each with its colour), the
 * helper under them, the Hindi on its card under that. It is the play that
 * brings a sign out and makes it hop, when the voice that is speaking says
 * its word (SIGNS and WHEN in paasdoor-plan.js): the four voices say a line
 * at four speeds.
 * `x` is its middle and `foot` the bottom of the card, both as they would be
 * `SIGN.depth` metres off; `depth` puts it that many metres out instead,
 * in the same place in the picture and as big in it. `k` makes it smaller.
 */
function sign(key, { words, help, hindi, x, foot, depth = SIGN.depth, k = 1 }) {
  const far = depth / SIGN.depth;
  const s = far * k;
  const put = (dx, y) => [r3(x * far + dx), r3(1.25 + (y - 1.25) * far), r3(-depth)];
  const GAP = 0.6;
  const height = SIGN.word * s;
  const all = words.reduce((sum, w) => sum + wide(w.text), 0) + GAP * (words.length - 1);
  const made = [];
  // Heights are measured up from the foot, as they would be near; `k` shrinks the stack towards its foot.
  const up = (metres) => foot + metres * k;
  const wordY = up(SIGN.card + SIGN.gap + SIGN.help + SIGN.gap);
  let left = -(all * height) / 2;
  words.forEach((w, i) => {
    const mid = left + (wide(w.text) * height) / 2;
    const spot = put(mid, wordY);
    made.push({
      id: `word${key}${words.length > 1 ? 'AB'[i] : ''}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: w.text, height: r3(height), depth: r3(height * 0.14), drop: 0, color: w.color, float: false, shadow: false, spacing: SPACING },
      position: at(...spot),
    });
    left += (wide(w.text) + GAP) * height;
  });
  const helpAt = put(0, up(SIGN.card + SIGN.gap));
  made.push({
    id: `help${key}`, build: 'letter3d', contact: false, castShadow: false,
    params: { char: help, height: r3(SIGN.help * s), depth: r3(SIGN.help * s * 0.14), drop: 0, color: words[0].color, float: false, shadow: false, spacing: SPACING },
    position: at(...helpAt),
  });
  const cardAt = put(0, up(0));
  made.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: r3(SIGN.card * s), card: CARD },
    position: at(...cardAt),
  });
  return made;
}
/** A sign over a far thing: `px` across the picture, the foot of its card `py` down it, `depth` metres out. */
const farSign = (key, { px, py, depth, ...more }) => sign(key, {
  ...more, depth,
  x: (xAt(px, depth) * SIGN.depth) / depth,
  foot: 1.25 + ((yAt(py, depth) - 1.25) * SIGN.depth) / depth,
});

/** Where a near sign's card begins: just over the horizon, beside the girl's head; or over her head. */
const BESIDE = 1.3, OVER = 1.72;
const mid = (a) => (a[0] + a[a.length - 1]) / 2;

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    key: 'Hello', length: 13500,
    say: {
      en: 'Hello kids! We say this for a thing that is near. We say that for a thing that is far. Let\'s look!',
      hi: 'नमस्ते बच्चो! पास की चीज़ के लिए हम दिस कहते हैं, यानी यह। दूर की चीज़ के लिए हम दैट कहते हैं, यानी वह। चलो देखें!',
    },
    signs: [
      ...sign('HelloThis', { words: [{ text: 'THIS', color: WARM.this }], help: 'near', hindi: 'यह (पास)', x: NEAR.ball.x - 0.25, foot: BESIDE }),
      ...farSign('HelloThat', { words: [{ text: 'THAT', color: COOL.that }], help: 'far', hindi: 'वह (दूर)', px: FAR.kite.px - 144, py: FAR.kite.py + 90, depth: FAR.kite.depth }),
    ],
  },
  {
    key: 'ThisBoat', length: 8500,
    say: { en: 'This is a boat. It is near me. This!', hi: 'दिस इज़ अ बोट। यह नाव है। नाव मेरे पास है। दिस!' },
    signs: sign('ThisBoat', { words: [{ text: 'THIS', color: WARM.this }], help: 'near', hindi: 'यह (पास)', x: STAND.thisboat.x - 0.06, foot: OVER }),
  },
  {
    key: 'ThatBoat', length: 8500,
    say: { en: 'That is a boat. It is far away. That!', hi: 'दैट इज़ अ बोट। वह नाव है। नाव बहुत दूर है। दैट!' },
    signs: farSign('ThatBoat', { words: [{ text: 'THAT', color: COOL.that }], help: 'far', hindi: 'वह (दूर)', px: mid(FAR.boat.px), py: 360 - FAR.boat.tall - 12, depth: FAR.boat.depth }),
  },
  {
    key: 'ThisCrab', length: 8500,
    say: { en: 'This is a crab. It is near me. This!', hi: 'दिस इज़ अ क्रैब। यह केकड़ा है। केकड़ा मेरे पास है। दिस!' },
    signs: sign('ThisCrab', { words: [{ text: 'THIS', color: WARM.this }], help: 'near', hindi: 'यह (पास)', x: NEAR.crab.x + 0.06, foot: BESIDE + 0.04 }),
  },
  {
    key: 'ThatLight', length: 9000,
    say: { en: 'That is a lighthouse. It is far away. That!', hi: 'दैट इज़ अ लाइटहाउस। वह दीपस्तंभ है। वह बहुत दूर है। दैट!' },
    // The lighthouse is tall: its word hangs beside its lamp, not over it.
    signs: farSign('ThatLight', { words: [{ text: 'THAT', color: COOL.that }], help: 'far', hindi: 'वह (दूर)', px: FAR.light.px - 188, py: 306, depth: FAR.light.depth }),
  },
  {
    key: 'TheseShells', length: 9500,
    say: { en: 'These are shells. Many things, near me. These!', hi: 'दीज़ आर शेल्स। ये सीपियाँ हैं। बहुत सारी, मेरे पास। दीज़!' },
    signs: sign('TheseShells', { words: [{ text: 'THESE', color: WARM.these }], help: 'near', hindi: 'ये (पास)', x: mid(NEAR.shells.xs), foot: BESIDE }),
  },
  {
    key: 'ThoseShips', length: 9500,
    say: { en: 'Those are ships. Many things, far away. Those!', hi: 'दोज़ आर शिप्स। वे जहाज़ हैं। बहुत सारे, बहुत दूर। दोज़!' },
    signs: farSign('ThoseShips', { words: [{ text: 'THOSE', color: COOL.those }], help: 'far', hindi: 'वे (दूर)', px: mid(FAR.ships.px) + FAR.ships.drift / 2, py: 276, depth: FAR.ships.depth }),
  },
  {
    key: 'Bye', length: 11000,
    say: {
      en: 'This and these are near. That and those are far. Well done, kids!',
      hi: 'दिस और दीज़ पास की चीज़ों के लिए। दैट और दोज़ दूर की चीज़ों के लिए। शाबाश बच्चो!',
    },
    signs: [
      ...sign('ByeNear', {
        words: [{ text: 'THIS', color: WARM.this }, { text: 'THESE', color: WARM.these }],
        help: 'near', hindi: 'यह, ये (पास)', x: xAt(400, SIGN.depth), foot: OVER + 0.04, k: 0.72,
      }),
      ...farSign('ByeFar', {
        words: [{ text: 'THAT', color: COOL.that }, { text: 'THOSE', color: COOL.those }],
        help: 'far', hindi: 'वह, वे (दूर)', px: 800, py: 248, depth: 58, k: 0.72,
      }),
    ],
  },
];
if (STEPS.length !== ACTS.length) throw new Error('paasdoor-plan.js has one act for each step: they no longer match');
// Every object of a sign must be one the play knows to bring out, or it would never be seen.
STEPS.forEach((s, i) => {
  const known = new Set(SIGNS[ACTS[i]].flatMap(({ key, comes }) => [...(comes?.length > 1 ? [`word${key}A`, `word${key}B`] : [`word${key}`]), `help${key}`, `hindi${key}`]));
  const made = s.signs.map((o) => o.id);
  if (made.length !== known.size || made.some((id) => !known.has(id))) throw new Error(`step ${i + 1}: its signs are not the ones paasdoor-plan.js lists for "${ACTS[i]}"`);
});

/* ----------------------------------------------------------- the place -- */

const SKY = '#eaf6fe';
const stage = {
  id: STAGE,
  _comment:
    'पास और दूर (near and far): the page the "This and That" lesson is played on. One plain sky all round and a flat calm sea out to a straight horizon, and nothing else in it. ' +
    'The lesson stands a low sandbank two metres in front of the child, with one girl on it; near things are on the sand beside her, far things 36 to 60 metres out on the sea. ' +
    'The sky, the sea and the play are app/src/builders/paasdoor.js; the wall of one colour behind them is app/src/builders/studio.js. WRITTEN BY tools/build/thisthat.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Low: it is kept for a little shine on the round heads; a bright sky washes the colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff6e6', intensity: 1.3, _comment: 'To the child\'s left, in front of the sandbank and above it: the girl\'s face is in the light, and each thing throws a short shadow back and to the right across the sand.' },
  light: { sky: '#f4fbff', ground: '#fbe7b9', intensity: 0.66 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: `0 0 ${BANK.z}`, contact: 0.3, contactLift: 0.012, _comment: 'Everything that throws a shadow is on the sandbank, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: SKY, radius: 320, shade: '#b08a4a', strength: 0 } },
  ],
};

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const play = { id: 'paasdoorPlay', build: 'paasdoor', contact: false, params: { acts: ACTS.join(' ') }, position: at(0, 0, 0) };
const objects = [play];
for (const s of STEPS) {
  objects.push(...s.signs);
  step(s.say, s.length, { show: [play.id, ...s.signs.map((o) => o.id)] });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'This and That as a little play at the sea (app/src/builders/paasdoor.js): one plain sky, one flat calm sea out to a straight horizon, a low sandbank close to the child and one girl on it. ' +
    'Near things are on the sand beside her and she touches them; far things are 36 to 60 metres out on the sea, made big enough to be clear, and she points at them. ' +
    'Hello: a hand on a beach ball (near), a kite far away in the sky (far). THIS: a toy sailing boat on the sand, she pats its bow; THAT: the same boat far out on the sea. ' +
    'THIS: a red crab scuttles to her feet and snaps its claws; THAT: a lighthouse far away, its lamp turning. THESE: five shells in a row at her feet; THOSE: four ships in a line on the horizon. ' +
    'Last, the crab and the shells near her and the lighthouse, the boat and the ships far off, and she waves. ' +
    'Each word is in solid letters with "near" or "far" under it and its Hindi on a card: near words warm and hung near, far words cool and hung far out over the far thing. ' +
    'The words are what the lesson has always said, so the clips are the old ones. Words and layout come from tools/build/thisthat.js and app/src/builders/paasdoor-plan.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
