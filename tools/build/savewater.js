#!/usr/bin/env node
/**
 * Lay the save-water lesson out, on a plain page of one colour.
 *
 *   node tools/build/savewater.js     writes app/stages/nalchowk.json
 *                                     and app/lessons/evs-lkg-save-water.json
 *
 * What we use water for, how not to waste it, and keeping home clean, each
 * one somebody DOING it, with the water itself thick and bright in every
 * step, and each one a small scene by itself on a low round stand, close to
 * the child: a girl holds her hands under a running tap; she fills a glass
 * and drinks; her mother pours water from a lota over the rice and vegetables
 * in a glass pot on the stove, where it is seen to rise and boil; the girl,
 * on a low stool, bathes with a bucket and a mug; her mother
 * scrubs a shirt and holds it up, dripping; the girl waters a flower that
 * hangs its head, and it stands up; the tap is left running, the bucket
 * spills over, and she runs to shut it; the tap drips, fat drop by fat drop,
 * and her mother tightens it; a pipe pours water away over the floor while a
 * flower wilts, her mother shuts it, and the girl gives the flower one mug
 * from a bucket; peel goes in the green dustbin and paper in the blue; and
 * they clap and cheer between the shut tap and the two bins. A round blue
 * drop of water with a face goes through it all with the child: sad while
 * water is wasted, glad when it stops. The girl and her mother are soft toys
 * built to go with it (app/src/builders/savewater-folk.js), and their faces
 * do the same.
 *
 * It was first all in one courtyard of a town house (which is why the place
 * is still called nalchowk): every scene was small, far off in its own
 * corner, with the five others, the doors, the windows and the town over
 * the wall all in the same view. Now only the scene the step is about is
 * there, near and raised.
 *
 * Covers three topics of the pre-primary sheet: LKG EVS "Uses of water",
 * UKG EVS "Save water, save trees" (the water half), and Nursery EVS
 * "Keeping my surroundings clean".
 *
 * The stand, every scene on it, the people and what they do are
 * app/src/builders/savewaterlife.js; it shows the scene each step needs and
 * puts the others away. Where everything stands is `waterPlan` in
 * app/src/builders/savewater-plan.js. The name of each step is written at
 * the upper left, always in the same place and the same deep blue: solid
 * letters standing still, on one line or two, with the Hindi on a card under
 * them.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (evs-lkg-save-water-s04.mp3): adding or moving a step means recording again
 * from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, EYE, WORD, waterPlan } from '../../app/src/builders/savewater-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-save-water';
const STAGE = 'nalchowk';
const plan = waterPlan();

/** The steps, in order, one for each act in savewater-plan.js. `word` is the step's name: short, so its letters are big, and it says what the Hindi under it says. `/` starts a second line. `wide`, where the scene leaves room, lets a longer name run further to the right. */
const STEPS = [
  {
    act: 'hello', word: 'WATER', hindi: 'पानी', length: 8000,
    say: { en: 'Hello kids! Water is very precious. Let us see how we use it.', hi: 'नमस्ते बच्चो! पानी बहुत कीमती है। चलो देखें, हम पानी का उपयोग कैसे करते हैं।' },
  },
  {
    act: 'drink', word: 'DRINK', hindi: 'पीना', length: 8500,
    say: { en: 'We drink water when we are thirsty.', hi: 'प्यास लगने पर हम पानी पीते हैं।' },
  },
  {
    act: 'cook', word: 'COOK', hindi: 'खाना पकाना', length: 8000,
    say: { en: 'We use water to cook our food.', hi: 'हम पानी से खाना पकाते हैं।' },
  },
  {
    act: 'bathe', word: 'BATHE', hindi: 'नहाना', length: 8500,
    say: { en: 'We use water to take a bath.', hi: 'हम पानी से नहाते हैं।' },
  },
  {
    act: 'wash', word: 'WASH', hindi: 'कपड़े धोना', length: 9000,
    say: { en: 'We use water to wash our clothes.', hi: 'हम पानी से कपड़े धोते हैं।' },
  },
  {
    act: 'plants', word: 'PLANTS', hindi: 'पौधों को पानी', length: 8000,
    say: { en: 'We give water to the plants.', hi: 'हम पौधों को पानी देते हैं।' },
  },
  {
    act: 'close', word: 'CLOSE/THE TAP', hindi: 'नल बंद करो', length: 8000,
    say: { en: 'The tap is running and the bucket is full. Close the tap!', hi: 'नल चल रहा है और बाल्टी भर गई है। नल बंद करो!' },
  },
  {
    act: 'drip', word: 'DRIP', hindi: 'टपकता नल', length: 9000,
    say: { en: 'Drip, drip, drip! A dripping tap wastes water. Get it fixed.', hi: 'टप, टप, टप! टपकता नल पानी बर्बाद करता है। उसे ठीक कराओ।' },
  },
  {
    act: 'bucket', word: 'BUCKET/AND MUG', hindi: 'बाल्टी और मग', length: 9500,
    say: { en: 'A pipe wastes water. Use a bucket and a mug.', hi: 'पाइप से पानी बर्बाद होता है। बाल्टी और मग से पानी डालो।' },
  },
  {
    act: 'bins', word: 'DUSTBIN', hindi: 'कूड़ेदान', length: 9000,
    say: { en: 'Keep our home clean. Peels go in the green dustbin, paper in the blue dustbin.', hi: 'घर को साफ़ रखो। छिलके हरे कूड़ेदान में, कागज़ नीले कूड़ेदान में।' },
  },
  {
    act: 'save', word: 'SAVE/WATER', hindi: 'पानी बचाओ', length: 8000,
    say: { en: 'Save water and keep our home clean. Well done, kids!', hi: 'पानी बचाओ और घर को साफ़ रखो। शाबाश बच्चो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in savewater-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

/** The colour of the page: a warm pale yellow, which blue water, brass, white foam, coral and green leaves all show on. */
const PAGE = '#ffe2a0';

const props = [
  { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#7a5410', strength: 0.3 } },
  { build: 'savewaterlife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the save-water lesson is taught on: one warm pale yellow all round, overhead and underfoot, and on it a low round stand of cream and coral, close to the child, with ONE small scene on it at a time: ' +
    'a brass tap on a cream pillar over a floor of pale tiles; a kitchen counter with a stove, a glass pot, rice and vegetables; a low stool with a bucket and a mug to bathe with; a wash tub on a low table with a line of washing behind; two pots of flowers; a green and a blue dustbin. ' +
    'It was a whole courtyard (नल चौक, which is where the name comes from) with all of these in it at once: each was small and far, and the eye had the others to go to. ' +
    'The stand, the scenes, the people, the water, the drop of water with a face, and what happens on each step are all `savewaterlife` (app/src/builders/savewaterlife.js); `acts` is what happens, in step order, and it shows only the scene a step needs. ' +
    'Where everything stands is `waterPlan` in app/src/builders/savewater-plan.js. ' +
    'WRITTEN BY tools/build/savewater.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75, _comment: 'Kept only for its light: the page (app/src/builders/studio.js) is all that is seen.' },
  sun: {
    position: '-5 9 8', color: '#fff6e6', intensity: 1.6,
    _comment: 'To the child\'s left and behind them: the front of everybody is in the light, and their shadows fall back and to the right.',
  },
  light: { sky: '#fff8e6', ground: '#ffd98a', intensity: 0.34 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0 0 -3', contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: `0 ${EYE} 0`, facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/**
 * A step's name: the word in solid letters and its Hindi on a card under it.
 * Every word stands on the same line and stands still, in the one deep blue;
 * a long one has smaller letters, and still stands on that line; a name of
 * two lines starts a little higher. The card is
 * a clear gap below the feet of the letters.
 */
function sign(key, word, hindi, wide) {
  const s = plan.sign;
  const widest = wide ?? s.widest;
  // A wider name starts at the same left edge, and runs further to the right.
  const x = s.x + (widest - s.widest) / 2;
  // The font has no letter for a space: two words are two sets of letters side by side, half a letter apart.
  const GAP = 0.5, rows = word.split('/').map((row) => row.split(' '));
  const perMetre = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const wholeOf = (words) => words.reduce((sum, text) => sum + perMetre(text), 0) + GAP * (words.length - 1);
  const height = Math.min(rows.length > 1 ? s.two : s.most, Math.floor((widest / Math.max(...rows.map(wholeOf))) * 100) / 100);
  const lines = rows.length > 1 ? rows.map((_, i) => s.top + s.raised - height - i * (height + s.apart)) : [s.top - s.most];
  const line = lines[lines.length - 1];
  const texts = rows.flatMap((words, r) => {
    let left = x - (wholeOf(words) * height) / 2;
    return words.map((text) => {
      const width = perMetre(text) * height, middle = left + width / 2;
      left += width + GAP * height;
      return { text, middle, y: lines[r] };
    });
  });
  const letters = texts.map(({ text, middle, y }, i) => ({
    id: `word${key}${i === texts.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
    // Thin letters: on a name this small and this near, letters as deep as they are tall are a row of slabs seen from below.
    params: { char: text, height, depth: 0.045, drop: 2, color: WORD, float: false, shadow: false, spacing: SPACING, halo: 0, curves: 8, bevels: 2 },
    position: at(middle, y, s.z),
  }));
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: s.card, card: '#fffdf4', ink: WORD },
      position: at(x, line - s.gap - s.card, s.z + 0.02),
      arrive: 'pop',
    },
  ];
}

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = sign(key, each.word, each.hindi, each.wide);
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Water: what we use it for, how not to waste it, and keeping home clean (sheet topics LKG EVS "Uses of water", UKG EVS "Save water, save trees", Nursery EVS "Keeping my surroundings clean"), ' +
    'each one somebody DOING it, with the water itself thick and bright, and each one a small scene by itself on a low round stand on a plain yellow page (app/stages/nalchowk.json), close to the child. ' +
    '"Hello kids!": the tap runs into the bucket, a girl holds her hands under it and then closes it, and her mother waves. Then: she fills a glass at the tap, turns to the child and drinks it; ' +
    'her mother pours water from a lota over the rice and vegetables in the glass pot on the stove, where it is seen to rise and come to the boil; the girl, on a low stool with foam in her hair, dips a mug in the bucket and pours it over her shoulder, twice; ' +
    'her mother, standing behind the wash tub, scrubs a shirt in the suds and holds it up by both its shoulders, dripping; two flowers hang their heads, the girl waters one from her can and it stands up; ' +
    'the tap is running, the bucket spills over and a pool spreads, and she sees it, worried, runs to shut it, and is glad; fat drops fall from the tap into the bucket, each with a splash, and her mother tightens it with a spanner; ' +
    'a green pipe pours water out over the floor while a flower wilts, her mother comes and shuts the tap, and the girl gives the flower one mug from a bucket, and it stands up; ' +
    'she shows a banana peel and a ball of paper and throws one into the green dustbin and one into the blue; and the two of them clap and cheer, the shut tap on one side and the two bins on the other. ' +
    'The girl and her mother are soft toys built for this lesson (app/src/builders/savewater-folk.js): they smile, and make a worried "oh!" while water runs away. ' +
    'A round blue drop of water with a face is the child\'s guide: it jumps into the glass, the pot and a flower pot, is beside itself while water is wasted, and leaps for joy at the end. ' +
    'The name of each step is at the upper left, always in the same place and the same deep blue, in solid letters that stand still, with its Hindi on a card under it. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); it is app/src/builders/savewaterlife.js, which shows only the scene the step needs. ` +
    'Words, layout and the place all come from tools/build/savewater.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
for (const o of objects) if (o.build === 'letter3d') console.log(`  ${o.params.char}: letters ${o.params.height} m`);
