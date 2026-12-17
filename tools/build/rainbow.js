#!/usr/bin/env node
/**
 * Lay the rainbow lesson out over the rain meadow.
 *
 *   node tools/build/rainbow.js     rewrites app/lessons/evs-nur-rainbow.json
 *
 * The lesson is a shower passing over a meadow: "Hello kids!", then rain from
 * a grey cloud, then the sun coming out (and every tree and fence post
 * getting its shadow back), then the rainbow across the whole sky. Then its
 * seven colours, ONE at a time from the top: that band bright and the rest of
 * the bow faint, and its name under the arch in solid letters of that very
 * colour. Last, the whole rainbow again. Twelve steps. The place is real
 * (app/stages/rainmeadow.json); the rain, the cloud, the sun and the bow are
 * drawn (app/src/builders/rainbow.js), because none of them is a thing one
 * can scan.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each colour
 * that is named. Marathi and Odia come from raw/translations/, as they do
 * for every lesson. A clip is named after its step (evs-nur-rainbow-s07.mp3),
 * so adding or moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { RAINBOW, WEATHER_COLOURS, meadowPlan } from '../../app/src/builders/rainbow-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'evs-nur-rainbow';

const HELLO = {
  say: { en: 'Hello kids! Today we will see a rainbow.', hi: 'नमस्ते बच्चो! आज हम इंद्रधनुष देखेंगे।' },
};

/** The three steps of weather. Their sentences are the ones the lesson always had. */
const RAIN = { word: 'RAIN', hindi: 'बारिश', say: { en: 'First, it rained.', hi: 'पहले बारिश हुई।' } };
const SUN = { word: 'SUN', hindi: 'सूरज', say: { en: 'Then the sun came out.', hi: 'फिर सूरज निकला।' } };
const BOW = { word: 'RAINBOW', hindi: 'इंद्रधनुष', say: { en: 'And look — a rainbow!', hi: 'और देखो — इंद्रधनुष!' } };

/** What the voice says while one band is the bright one. */
const SAY = {
  red: { en: 'This is red.', hi: 'यह लाल है।' },
  orange: { en: 'This is orange.', hi: 'यह नारंगी है।' },
  yellow: { en: 'This is yellow.', hi: 'यह पीला है।' },
  green: { en: 'This is green.', hi: 'यह हरा है।' },
  blue: { en: 'This is blue.', hi: 'यह नीला है।' },
  indigo: { en: 'This is indigo.', hi: 'यह जामुनी है।' },
  violet: { en: 'This is violet.', hi: 'यह बैंगनी है।' },
};

const LAST = { say: { en: 'A rainbow has seven colours.', hi: 'इंद्रधनुष में सात रंग होते हैं।' } };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, weather: 7000, colour: 6000, last: 7500 };

/** How much of the whole bow is left while one of its bands is being named. */
const FAINT = 0.2;

/**
 * The checker allows a place four different models. A meadow that is one tree
 * and a fence is a lawn: this one has twelve, all small.
 */
const BUDGET = {
  distinctProps: 12,
  why:
    'Twelve models stand in the meadow (mango tree, fence, sheep, sunflower, lotus, boulder, fern, barn, hay bale, bench, wheelbarrow, and the far tree of the tree line) where a place is allowed four: ' +
    'a meadow after rain is made of many small things, and one tree with a fence is a lawn. All are light; the heaviest is the mango tree at 4,300 triangles. ' +
    'Nothing the lesson itself shows is a model: the rain, the cloud, the sun and the rainbow are drawn.',
};

const plan = meadowPlan();
const font = await loadFont();
const tables = await loadTables();

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/**
 * What every name in the lesson shares: solid letters that drop in under the
 * arch. A whole word then sways a little, as the names in the other lessons
 * do; letters placed one by one (`x`) hang still, or each would sway on its
 * own and the word would come apart.
 */
const letters = (id, char, height, color, side, x) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char, height, depth: 0.24, drop: 3, color, ...(side ? { side } : {}), float: x === undefined, shadow: false, spacing: SPACING },
  position: at(plan.word.x + (x ?? 0), plan.word.y, plan.word.z),
});

const card = (key, hindi) => ({
  id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
  params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
  position: at(plan.hindi.x, plan.hindi.y, plan.hindi.z),
  arrive: 'pop',
});

/** A name under the arch: the word in solid letters of one colour, and its Hindi on a card under it. */
function sign(key, word, hindi, color, side) {
  const height = letterHeight(font, word, plan.word.most, plan.word.widest);
  return [letters(`word${key}`, word, height, color, side), card(key, hindi)];
}

/**
 * RAINBOW has seven letters and the rainbow has seven colours, so the word is
 * written one letter to a colour, in the order of the bow: R red … W violet.
 *
 * Each letter is its own solid thing, so each has to be told where to stand.
 * `letter3d` puts a letter's middle on its own position; here the middles are
 * worked out from the font, each letter moved along by the width the font
 * gives the ones before it, exactly as it would be inside one word.
 */
function rainbowWord(key, word, hindi) {
  const height = letterHeight(font, word, plan.word.most, plan.word.widest);
  const em = height / 0.714; // Noto's cap height, in em
  const { unitsPerEm, glyphs } = font;

  let pen = 0;
  const spans = [...word].map((char) => {
    const xs = glyphs[char].commands.flatMap((c) => c.slice(1).filter((_, i) => i % 2 === 0));
    const span = { char, left: pen + Math.min(...xs), right: pen + Math.max(...xs) };
    pen += glyphs[char].advance + SPACING * unitsPerEm;
    return span;
  });
  const middle = (spans[0].left + spans[spans.length - 1].right) / 2;

  return [
    ...spans.map((span, i) => ({
      ...letters(
        `word${key}${i + 1}`, span.char, height, RAINBOW[i].ink, RAINBOW[i].edge,
        (((span.left + span.right) / 2 - middle) / unitsPerEm) * em,
      ),
    })),
    card(key, hindi),
  ];
}

/** A thing in the sky: it stands on nothing and throws no shadow. */
const sky = (id, build, where, params) => ({
  id, build, contact: false, castShadow: false, params,
  position: at(where.x, where.y, where.z),
});

const bow = (id, band, more) => sky(id, 'rainbowband', plan.bow, { band, radius: plan.bow.radius, width: plan.bow.band, ...more });

// The weather. (Not `sun`: the land's own sun light is the page's `#sun`, and
// a lesson thing of the same name would be taken for it.)
const cloud = sky('rainCloud', 'stormcloud', plan.cloud, {
  width: plan.cloud.width, depth: plan.cloud.depth, height: plan.cloud.height, puffs: 140, size: 13, drift: 1.5, seed: 4,
});
const rain = sky('rainFall', 'rainfall', plan.rain, {
  width: plan.rain.width, depth: plan.rain.depth, height: plan.rain.height, drops: 520, near: 340, reach: 10.5, seed: 3,
  // It fills the meadow's puddles, which stay for the rest of the lesson: the rainbow comes to a wet meadow.
  fills: 6,
});
const grey = sky('greySky', 'overcast', { x: 0, y: 0, z: 0 }, {});
const sun = sky('sunDisc', 'sunglow', plan.sun, { radius: plan.sun.radius });

// The rainbow: whole, whole but faint, and each of its seven bands alone.
const whole = bow('bow', -1, { opacity: 0.92, sweep: 2.4 });
const faint = bow('bowFaint', -1, { opacity: FAINT, sweep: 0 });
const bands = RAINBOW.map((colour, i) => bow(`band${cap(colour.id)}`, i, { opacity: 1, sweep: 1.5 }));

const title = rainbowWord('Rainbow', BOW.word, BOW.hindi);
const rainSign = sign('Rain', RAIN.word, RAIN.hindi, WEATHER_COLOURS.rain);
const sunSign = sign('Sun', SUN.word, SUN.hindi, WEATHER_COLOURS.sun, WEATHER_COLOURS.sunEdge);

const objects = [...title, ...rainSign, ...sunSign, grey, cloud, rain, sun, whole, faint, ...bands];
const ids = (things) => things.map((thing) => thing.id);
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids! Today we will see a rainbow.": the meadow in the sun, and the word in its seven colours.
step(HELLO.say, LENGTH.hello, { show: ids(title) });

// "First, it rained.": the sky goes grey, the shadows go, and rain falls from the cloud.
step(RAIN.say, LENGTH.weather, { show: [...ids(rainSign), grey.id, cloud.id, rain.id] });

// "Then the sun came out.": the cloud clears, the light and the shadows come back, and there is the sun.
step(SUN.say, LENGTH.weather, { show: [...ids(sunSign), sun.id] });

// "And look — a rainbow!": it paints itself across the sky.
step(BOW.say, LENGTH.weather, { show: [...ids(title), sun.id, whole.id] });

// "This is red.": that band bright, the rest of the bow faint, and its name in its own colour.
RAINBOW.forEach((colour, i) => {
  const name = cap(colour.id);
  const named = sign(name, colour.word, colour.hindi, colour.ink, colour.edge);
  objects.push(...named);
  step(SAY[colour.id], LENGTH.colour, { show: [...ids(named), sun.id, faint.id, bands[i].id] });
});

// "A rainbow has seven colours.": the whole bow again.
step(LAST.say, LENGTH.last, { show: [...ids(title), sun.id, whole.id] });

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'rainmeadow',
  notes:
    'A rainbow over a meadow after rain, and its seven colours one at a time. ' +
    '"Hello kids!" first, over the meadow in the sun. Then rain from a grey cloud (the light goes dull and the shadows go), then the sun comes out (the shadows come back), then the rainbow paints itself across the sky. ' +
    'Then each colour from the top, red to violet: that band bright, the rest of the bow faint, and its name under the arch in solid letters of that colour and in Hindi, while the voice says "This is red." ' +
    'Last, the whole rainbow again. The rain, the cloud, the sun and the bow are drawn (app/src/builders/rainbow.js). ' +
    'Words and layout both come from tools/build/rainbow.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
