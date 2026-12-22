#!/usr/bin/env node
/**
 * Tens and ones, with ice-cream sticks, on the counting board in number land.
 *
 *   node tools/build/tensones.js    rewrites app/lessons/math-ukg-tens-ones.json
 *
 * The sheet asked for: UKG Maths "Tens and ones" (place value).
 *
 * The counting lessons (tools/build/counting.js) already say that 23 is two
 * tens and three ones: a ten comes whole, as a tray of ten balls on the rack
 * over the board, and the ones are single balls in the board's boxes. This
 * lesson teaches where a ten comes from. The ones are loose ice-cream sticks,
 * one standing in each box. When the tenth stick is in, the ten fly together,
 * a rubber band goes round them, and the bundle goes up to its place on the
 * rack, where the counting lessons put a tray. Then 13, 20, 25, 31 and 47 are
 * built from bundles and loose sticks as the voice names the tens and the
 * ones.
 *
 * Same board, same colours as the counting lessons: the tens are blue (the
 * bundles' cards, the tens digit, TENS / दहाई) and the ones are red (the lit
 * boxes, the ones digit, ONES / इकाई).
 *
 * WHEN each stick and bundle comes is written here (`BEAT`), in seconds from
 * the start of its step, and played by `perform` (app/src/behaviours/perform.js),
 * so it is the same on every headset and holds still on Pause. The beats are a
 * guess at the voice's pace until the clips exist: once they are recorded,
 * listen to the bundle step and to "Forty-seven", and change BEAT, not the words.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { boardPlan, rackPlan } from '../../app/src/builders/board-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-tens-ones';
const BOARD_Z = -6;
const TENS = '#1557d6';
const ONES = '#cf1414';
const CARD = '#fff3b0';
const TINY = 0.0001;
const round = (v) => Number(v.toFixed(3));

/** The voice's pace, in seconds from the start of a step. */
const BEAT = {
  /** Counting the loose sticks in: the first, and the gap between two. */
  // Measured from the recorded English clips (Whisper word times, 2026-12-19).
  count: { first: 4.2, gap: 0.52 },
  /** Tying them: they fly together, the band is on, the bundle goes up. */
  tie: { gather: 2.4, tied: 4.8, lift: 7.0, up: 8.1 },
  /** A number: its tens come in, then its ones. */
  tens: { first: 1.1, gap: 0.3 },
  ones: { first: 2.1, gap: 0.25 },
};

const HINDI_N = { 13: 'तेरह', 20: 'बीस', 25: 'पच्चीस', 31: 'इकतीस', 47: 'सैंतालीस' };
const EN_N = { 13: 'Thirteen', 20: 'Twenty', 25: 'Twenty-five', 31: 'Thirty-one', 47: 'Forty-seven' };
const EN_COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const HI_COUNT = ['', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'];
const NUMBERS = [13, 20, 25, 31, 47];

const plan = boardPlan();
const rack = rackPlan(plan);
const font = await loadFont();
const tables = await loadTables();
let old = null;
try { old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); } catch { /* first build */ }

/** The clear left of the board, as counting.js lays it: two digit cells, and under each its word and card. */
const LEFT = {
  x: plan.numberX + 0.085,
  cell: 0.9,
  digit: { y: plan.sill + 1.52, z: BOARD_Z + 0.32, height: 1 },
  word: { y: plan.sill + 0.84, z: BOARD_Z + 0.25 },
  card: { y: plan.sill + 0.42, z: BOARD_Z + 0.12, height: 0.3 },
};
const tensX = LEFT.x - LEFT.cell / 2;
const onesX = LEFT.x + LEFT.cell / 2;

const objects = [];
const xyz = (s) => s.split(' ').map(Number);
const p = (t, where, size = 1, more = {}) => ({ t: round(t), at: where.map(round), yaw: 0, size, stop: true, ...more });
/** A path that keeps a thing unseen until `t`, then pops it up where it stands. */
const popAt = (where, t) => ({ path: [p(0, where, TINY), p(t, where, TINY), p(t + 0.2, where, 1.12), p(t + 0.36, where, 1)] });

const RACK = { id: 'rack', build: 'tensrack', contact: false, params: {}, position: at(0, 0, BOARD_Z) };
objects.push(RACK);

/* ------------------------------------------------------------ the pieces -- */

const stickAt = (i) => {
  const box = plan.box(i);
  return [round(box.x), round(box.y + 0.38), round(BOARD_Z + 0.33)];
};
const litAt = (i) => [round(plan.box(i).x), round(plan.box(i).mid), round(BOARD_Z + 0.012)];
const placeAt = (t) => [round(rack.place(t).x), round(rack.place(t).y), round(BOARD_Z + 0.02)];

const stick = (id, where, perform) => ({
  id, build: 'icestick', contact: false,
  // Pale, new wood: the darker tan it was nearly vanished against the red of a lit box.
  params: { color: ['#f4dfb2', '#efd6a2', '#f7e6c0'][id.length % 3] },
  position: at(...where),
  ...(perform ? { perform } : { arrive: { how: 'fall', from: 0.45, duration: 0.7 } }),
});
const lit = (id, i, perform) => ({
  id, build: 'countlit', contact: false, castShadow: false,
  params: { n: i, color: ONES },
  position: at(...litAt(i)),
  ...(perform ? { perform } : { arrive: 'pop' }),
});
const bundle = (id, t, perform) => ({
  id, build: 'stickbundle', contact: false, castShadow: false,
  params: { card: t, color: TENS },
  position: at(...placeAt(t)),
  ...(perform ? { perform } : { arrive: 'pop' }),
});
const digit = (id, char, colour, x) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char, height: LEFT.digit.height, depth: 0.2, drop: 3, color: colour, shadow: false },
  position: at(x, LEFT.digit.y, LEFT.digit.z),
});
const word = (id, char, colour, x) => {
  const height = letterHeight(font, char, 0.26, LEFT.cell - 0.2);
  return {
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char, height, depth: round(height * 0.3), drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
    position: at(x, LEFT.word.y, LEFT.word.z),
  };
};
const card = (id, char, x, y = LEFT.card.y) => ({
  id, build: 'wordcard', contact: false, castShadow: false,
  params: { char, height: LEFT.card.height, card: CARD },
  position: at(x - 0.025, y, LEFT.card.z),
  arrive: 'pop',
});

// The two labels every number step shows, under their digits.
const labels = [
  word('wordTens', 'TENS', TENS, tensX), card('cardTens', 'दहाई', tensX),
  word('wordOnes', 'ONES', ONES, onesX), card('cardOnes', 'इकाई', onesX),
];
objects.push(...labels);
const labelIds = labels.map((o) => o.id);

const { steps, add } = stepsFor(LESSON, tables, old);

/* ---------------------------------------------------------------- hello -- */

const TITLE_X = -2.44;
const titleWord = (id, char, y, colour, most) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char, height: letterHeight(font, char, most, 1.9), depth: 0.14, drop: 3, color: colour, float: false, shadow: false, spacing: SPACING },
  position: at(TITLE_X, y, BOARD_Z + 0.3),
});
const title = [
  titleWord('titleTens', 'TENS', 2.2, TENS, 0.5),
  titleWord('titleAnd', 'AND', 1.68, '#7b2fbe', 0.3),
  titleWord('titleOnes', 'ONES', 1.15, ONES, 0.5),
  { id: 'titleHindi', build: 'wordcard', contact: false, castShadow: false, params: { char: 'दहाई और इकाई', height: 0.3, card: CARD }, position: at(TITLE_X - 0.025, 0.66, BOARD_Z + 0.12), arrive: 'pop' },
];
objects.push(...title);
// One loose stick and one bundle, to show what is coming.
const helloStick = stick('helloStick', stickAt(1));
const helloBundle = bundle('helloBundle', 1);
objects.push(helloStick, helloBundle, lit('helloLit', 1));
add(
  {
    en: 'Hello kids! Today we learn tens and ones, with sticks. One stick is a one. A bundle of ten sticks is a ten.',
    hi: 'नमस्ते बच्चो! आज हम तीलियों से दहाई और इकाई सीखेंगे। एक तीली एक इकाई है। दस तीलियों का बंडल एक दहाई है।',
  },
  10000,
  { show: ['rack', ...title.map((o) => o.id), 'helloLit', 'helloStick', 'helloBundle'], highlight: 'titleTens' },
);

/* ------------------------------------------- count ten loose sticks in -- */

{
  const show = ['rack', 'wordOnes', 'cardOnes'];
  for (let i = 1; i <= 10; i += 1) {
    const t = BEAT.count.first + (i - 1) * BEAT.count.gap;
    objects.push(
      stick(`countStick${i}`, stickAt(i), {
        path: [p(0, stickAt(i), TINY), p(t, [stickAt(i)[0], stickAt(i)[1] + 0.45, stickAt(i)[2]], TINY), p(t + 0.3, stickAt(i), 1)],
      }),
      lit(`countLit${i}`, i, popAt(litAt(i), t + 0.25)),
    );
    show.push(`countLit${i}`, `countStick${i}`);
  }
  add(
    {
      en: 'Here are some sticks. Each stick is a one. Let us count them: one, two, three, four, five, six, seven, eight, nine, ten!',
      hi: 'ये कुछ तीलियाँ हैं। हर तीली एक इकाई है। चलो गिनें: एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ, दस!',
    },
    13000,
    { show, highlight: 'wordOnes' },
  );
}

/* ---------------------------------------------- tie them into a bundle -- */

{
  const { gather, tied, lift, up } = BEAT.tie;
  // Where they meet: in front of the boxes, between the two rows.
  const meet = [round(plan.boxesLeft + plan.boxesWidth / 2), round(plan.floor + plan.rise * 0.95), round(BOARD_Z + 0.75)];
  const show = ['rack'];
  for (let i = 1; i <= 10; i += 1) {
    const home = stickAt(i);
    const k = gather + (i - 1) * 0.07;
    // In a bundle the sticks stand two rows of five: each flies to near its own place in it.
    const near = [round(meet[0] + (((i - 1) % 5) - 2) * 0.11), meet[1], round(meet[2] + (i > 5 ? -0.03 : 0))];
    objects.push(
      stick(`tieStick${i}`, home, {
        path: [p(0, home), p(k, home), p(k + 0.9, near, 1, { arc: 0.25 }), p(tied - 0.05, near), p(tied + 0.05, near, TINY)],
      }),
      lit(`tieLit${i}`, i, { path: [p(0, litAt(i)), p(k, litAt(i)), p(k + 0.3, litAt(i), TINY)] }),
    );
    show.push(`tieLit${i}`, `tieStick${i}`);
  }
  const dest = placeAt(1);
  // The bundle, tied, in front of the boxes; it goes up to the rack and gives way to the bundle on its card there.
  objects.push(
    {
      id: 'tieBundle', build: 'stickbundle', contact: false, params: { card: 0 },
      position: at(...meet),
      perform: {
        path: [
          p(0, meet, TINY), p(tied - 0.05, meet, TINY), p(tied + 0.15, meet, 1.15), p(tied + 0.35, meet, 1),
          p(lift, meet), p(up, [dest[0], dest[1] - 0.06, dest[2] + 0.3], 0.64, { arc: 0.5 }), p(up + 0.1, [dest[0], dest[1] - 0.06, dest[2] + 0.3], TINY),
        ],
      },
    },
    bundle('tieTen', 1, popAt(dest, up)),
    { ...word('tieWordTens', 'TENS', TENS, tensX), perform: popAt(xyz(word('x', 'TENS', TENS, tensX).position), up) },
    { ...card('tieCardTens', 'दहाई', tensX), arrive: undefined, perform: popAt(xyz(card('x', 'दहाई', tensX).position), up + 0.2) },
  );
  show.push('tieBundle', 'tieTen', 'tieWordTens', 'tieCardTens', 'wordOnes', 'cardOnes');
  add(
    {
      en: 'Ten ones make one ten! We tie the ten sticks together with a rubber band. Now they are a bundle. One bundle is one ten.',
      hi: 'दस इकाई मिलकर एक दहाई बनती है! हम दस तीलियों को रबर बैंड से बाँधते हैं। अब यह एक बंडल है। एक बंडल एक दहाई है।',
    },
    14000,
    { show, highlight: 'tieTen' },
  );
}

/* -------------------------------------------- numbers from tens and ones -- */

for (const n of NUMBERS) {
  const t = Math.floor(n / 10);
  const o = n % 10;
  const show = ['rack', ...labelIds];
  objects.push(digit(`tensDigit${n}`, String(t), TENS, tensX), digit(`onesDigit${n}`, String(o), ONES, onesX));
  show.push(`tensDigit${n}`, `onesDigit${n}`);
  for (let i = 1; i <= t; i += 1) {
    objects.push(bundle(`n${n}Ten${i}`, i, popAt(placeAt(i), BEAT.tens.first + (i - 1) * BEAT.tens.gap)));
    show.push(`n${n}Ten${i}`);
  }
  for (let i = 1; i <= o; i += 1) {
    const when = BEAT.ones.first + (i - 1) * BEAT.ones.gap;
    objects.push(
      stick(`n${n}One${i}`, stickAt(i), { path: [p(0, stickAt(i), TINY), p(when, [stickAt(i)[0], stickAt(i)[1] + 0.45, stickAt(i)[2]], TINY), p(when + 0.3, stickAt(i), 1)] }),
      lit(`n${n}Lit${i}`, i, popAt(litAt(i), when + 0.25)),
    );
    show.push(`n${n}Lit${i}`, `n${n}One${i}`);
  }
  const tensEn = `${EN_COUNT[t][0].toUpperCase()}${EN_COUNT[t].slice(1)} ${t === 1 ? 'ten' : 'tens'}`;
  const onesEn = o === 0 ? 'no ones' : `${EN_COUNT[o]} ${o === 1 ? 'one' : 'ones'}`;
  const onesHi = o === 0 ? 'कोई इकाई नहीं' : `${HI_COUNT[o]} इकाई`;
  add(
    {
      en: `${EN_N[n]}. ${tensEn} and ${onesEn}. ${EN_N[n]}!`,
      hi: `${HINDI_N[n]}। ${HI_COUNT[t]} दहाई और ${onesHi}। ${HINDI_N[n]}!`,
    },
    Math.round((Math.max(BEAT.ones.first + o * BEAT.ones.gap, BEAT.tens.first + t * BEAT.tens.gap) + 3.5) * 2) * 500,
    { show, highlight: `tensDigit${n}` },
  );
}

/* ------------------------------------------------------------------ bye -- */

objects.push(...title.map((o) => ({ ...o, id: `${o.id}End` })));
objects.push({ ...helloStick, id: 'byeStick' }, { ...helloBundle, id: 'byeBundle' }, lit('byeLit', 1));
add(
  {
    en: 'Well done! A bundle of ten sticks is one ten. A loose stick is one. Tens and ones make our numbers!',
    hi: 'शाबाश! दस तीलियों का बंडल एक दहाई है। एक अकेली तीली एक इकाई है। दहाई और इकाई से संख्याएँ बनती हैं!',
  },
  8000,
  { show: ['rack', ...title.map((o) => `${o.id}End`), 'byeLit', 'byeStick', 'byeBundle'], highlight: 'titleTensEnd' },
);

const lesson = {
  id: LESSON,
  template: 'count',
  stage: 'numberland',
  notes:
    'UKG Maths "Tens and ones" (place value), in number land on the counting board, in the colours of the counting lessons. ' +
    'The ones are loose ice-cream sticks, one standing in each lit box; the tens are bundles of ten sticks tied with a rubber band, ' +
    'each on a blue card in its place on the rack over the board, where the counting lessons put a tray of ten balls. ' +
    'Step 2 counts ten loose sticks in; step 3 ties them into a bundle that goes up to the rack; then 13, 20, 25, 31 and 47 ' +
    'are built from bundles and sticks as the voice names the tens and the ones. When each comes is written in ' +
    'tools/build/tensones.js (`BEAT`), to the pace of the voice: change it there.',
  budget: {
    triangles: 150000,
    why: 'Every stick is drawn in code (about 150 triangles); a step shows the board, the rack, at most four bundles of ten and nine loose sticks.',
  },
  objects,
  steps,
};

const file = lessonFile(LESSON);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
