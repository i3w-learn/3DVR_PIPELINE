#!/usr/bin/env node
/**
 * Write "Skip counting" (math-ukg-skip-counting) and its place: node tools/build/skipcount.js writes app/stages/osara.json and app/lessons/math-ukg-skip-counting.json.
 *
 * The lesson is one play, `osara` (app/src/builders/osara.js): the porch of a village school on the morning of its fair. A hoopoe jumps along a path of number stones, over those that are skipped,
 * and with every jump exactly one more comes:
 *
 *   in twos   a pair of chappals on the rack:   2, 4, 6 … 20
 *   in fives  a handprint on the white wall:    5, 10, 15 … 50
 *   in tens   a ten-rupee note on the board:    10, 20, 30 … 100
 *
 * What is said is what it always was, so every line keeps its clip. The clips of the numbers say "Now say, eight.": the landing waits for the number itself. The seconds of all words, in each of the
 * four languages, are in tools/build/skipcount-times.json (measured on the clips). No step is ever made shorter than it was (LEAST).
 */

import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-ukg-skip-counting', STAGE = 'osara', TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'skipcount-times.json'), 'utf8'));
/** How long each step was, in seconds. */
const LEAST = [10.5, 8.5, 8.5, 9.5, 4, 8.5, 3.5, 4, 4, 4, 4, 4, 10.5, 10, 8.5, 6.5, 7, 8.5, 4, 4, 4, 3.5, 4, 4, 12, 11, 7.5, 6, 8.5, 8.5, 3.5, 4, 4, 4, 3.5, 3.5, 11.5, 8];

/** The numbers, in each language's words. */
const WORDS = {
  2: ['Two', 'दो'], 4: ['Four', 'चार'], 6: ['Six', 'छह'], 8: ['Eight', 'आठ'], 10: ['Ten', 'दस'],
  12: ['Twelve', 'बारह'], 14: ['Fourteen', 'चौदह'], 16: ['Sixteen', 'सोलह'], 18: ['Eighteen', 'अठारह'], 20: ['Twenty', 'बीस'],
  5: ['Five', 'पाँच'], 15: ['Fifteen', 'पंद्रह'], 25: ['Twenty-five', 'पच्चीस'], 30: ['Thirty', 'तीस'], 35: ['Thirty-five', 'पैंतीस'],
  40: ['Forty', 'चालीस'], 45: ['Forty-five', 'पैंतालीस'], 50: ['Fifty', 'पचास'], 60: ['Sixty', 'साठ'], 70: ['Seventy', 'सत्तर'],
  80: ['Eighty', 'अस्सी'], 90: ['Ninety', 'नब्बे'], 100: ['One hundred', 'सौ'],
};
const said = (n) => ({ en: `${WORDS[n][0]}.`, hi: `${WORDS[n][1]}।` });

const HELLO = { en: 'Hello kids! Today we will skip count. We jump over numbers, and count in twos, fives and tens!', hi: 'नमस्ते बच्चो! आज हम छलांग लगाकर गिनेंगे। हम दो-दो, पाँच-पाँच और दस-दस करके गिनेंगे!' };
const BYE = { en: 'Well done, kids! We counted in twos, in fives and in tens.', hi: 'शाबाश बच्चो! हमने दो-दो, पाँच-पाँच और दस-दस करके गिना।' };

const LANGS = ['en', 'hi', 'mr', 'or'];
/** The three runs: what is said when a run begins and when it is said over again. */
const RUNS = [
  {
    key: 'twos', by: 2,
    intro: { en: 'Look, chappals! One pair has two chappals. Let us count in twos.', hi: 'देखो, चप्पलें! एक जोड़ी में दो चप्पलें होती हैं। चलो दो-दो करके गिनें।' },
    recap: { en: 'Two, four, six, eight, ten, twelve, fourteen, sixteen, eighteen, twenty! Twenty chappals.', hi: 'दो, चार, छह, आठ, दस, बारह, चौदह, सोलह, अठारह, बीस! बीस चप्पलें।' },
  },
  {
    key: 'fives', by: 5,
    intro: { en: 'Now look at the wall. Each handprint has five fingers. Let us count in fives.', hi: 'अब दीवार देखो। हर हाथ के छापे में पाँच उँगलियाँ हैं। चलो पाँच-पाँच करके गिनें।' },
    recap: { en: 'Five, ten, fifteen, twenty, twenty-five, thirty, thirty-five, forty, forty-five, fifty! Fifty fingers.', hi: 'पाँच, दस, पंद्रह, बीस, पच्चीस, तीस, पैंतीस, चालीस, पैंतालीस, पचास! पचास उँगलियाँ।' },
  },
  {
    key: 'tens', by: 10,
    intro: { en: 'Here are ten rupee notes. Each note is ten rupees. Let us count in tens.', hi: 'ये दस रुपये के नोट हैं। हर नोट दस रुपये का है। चलो दस-दस करके गिनें।' },
    recap: { en: 'Ten, twenty, thirty, forty, fifty, sixty, seventy, eighty, ninety, one hundred! One hundred rupees.', hi: 'दस, बीस, तीस, चालीस, पचास, साठ, सत्तर, अस्सी, नब्बे, सौ! सौ रुपये।' },
  },
];

/** What is written large in the steps in which nothing is counted. */
const WRITTEN = { hello: ['SKIP COUNTING', 'छलांग वाली गिनती'], twos: ['CHAPPALS', 'चप्पलें'], fives: ['HANDPRINT', 'हाथ का छापा'], tens: ['TEN RUPEES', 'दस रुपये'], bye: ['WELL DONE', 'शाबाश'] };
/** The questions: after which step of a run (0 to 9: that count; 10: the whole run), the number they start from, the plates, which is right. Written only, in all four languages. */
const ROUNDS = { twos: [[4, 8, [9, 10, 12]], [10, 14, [15, 18, 16]]], fives: [[5, 25, [30, 26, 35]], [10, 40, [50, 41, 45]]], tens: [[5, 50, [51, 60, 70]], [10, 80, [90, 81, 100]]] }, ASK = { en: (n) => `What comes after ${n}?`, hi: (n) => `${n} के बाद क्या आएगा?`, mr: (n) => `${n} नंतर काय येईल?`, or: (n) => `${n} ପରେ କ'ଣ ଆସିବ?` };
/** So much longer is a step that asks: time to look, to choose, and to be glad (seconds). */
const TURN = 10.2;
const gameOf = (part, k, by) => { const r = ROUNDS[part]?.find(([at]) => at === k); if (!r) return {}; const [, n, cards] = r, right = cards.indexOf(n + by); if (right < 0) throw new Error(`no right plate after ${n}`); return { game: { from: n / by - 1, cards, right, ask: Object.fromEntries(LANGS.map((l) => [l, ASK[l](n)])) } }; };
const all = [{ act: 'hello', word: 'hello', say: HELLO, at: TIMES.hello }, ...RUNS.flatMap(({ key: part, by, intro, recap }) => [{ act: 'intro', part, word: part, say: intro, at: TIMES[part].introAt }, ...TIMES[part].land.map((row, k) => ({ act: 'count', part, k, say: said(by * (k + 1)), ...gameOf(part, k, by), at: Object.fromEntries(LANGS.map((l, n) => [l, [row[n]]])) })), { act: 'recap', part, say: recap, ...gameOf(part, 10, by), at: TIMES[part].run }]), { act: 'bye', word: 'bye', say: BYE, at: TIMES.bye }];
const stage = {
  id: STAGE,
  _comment: 'The porch of a village school on the morning of its fair, for skip counting. All that is seen is the lesson\'s own (app/src/builders/osara.js and its helpers), its sun too goes with the play. WRITTEN BY tools/build/skipcount.js: change the place there, not here.',
  sky: { hdri: 'chowk.jpg', intensity: 0.55, _comment: 'A town square in morning light, painted for this project: only for the soft light from all round and the shine in eyes and brass.' },
  sun: { position: '-4.2 3.25 3.3', color: '#ffd296', intensity: 3.1, _comment: 'Low and golden, from the left behind the child; the play sets it.' },
  light: { sky: '#d3e0f4', ground: '#b08a62', intensity: 0.85 },
  fog: { color: '#d8c6a2', near: 24, far: 95 },
  shadows: true, shadow: { extent: 1.42, mapSize: 2048, centre: '0 0.7 -1.4', contact: 0 }, start: { position: '0 1.2 0', facing: 0 }, props: [],
};
/** key, text, Hindi letters: every figure and word that is written. */
const words = [...new Set(RUNS.flatMap((r) => Array.from({ length: 10 }, (_, k) => r.by * (k + 1))))].sort((a, b) => a - b).flatMap((n) => [[`n${n}`, String(n), false], [`e${n}`, WORDS[n][0].toUpperCase().replace(/[- ]/, '\n'), false], [`h${n}`, WORDS[n][1], true]]).concat(Object.entries(WRITTEN).flatMap(([k, [en, hi]]) => [[`w${k}`, k === 'tens' ? en.replace(' ', '\n') : en, false], [`v${k}`, hi, true]]));
const plan = { eye: 1.2, names: Object.fromEntries(Object.entries(WORDS).map(([n, w]) => [n, w[0]])), words, steps: all.map(({ say, ...s }, i) => ({ ...s, long: LEAST[i], length: Math.round(10 * (LEAST[i] + (s.game ? TURN : 0))) / 10 })) };

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null); old?.steps?.forEach((s, i) => { s.duration = LEAST[i] * 1000; });
const { steps, add } = stepsFor(LESSON, await loadTables(), old), play = { id: 'osaraPlay', build: 'osara', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }; all.forEach(({ say }, i) => add(say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON, template: old?.template ?? 'identify', stage: STAGE, music: musicOf('math-ukg-skip-counting'),
  notes: 'The porch of a village school on the morning of its fair (app/stages/osara.json, app/src/builders/osara.js). A hoopoe jumps along a path of number stones, from each number that is said to the next, over the pale ones that are skipped, and lands at the word; with each jump exactly one more comes: a pair of chappals on the rack (2 … 20), a painted handprint on the white wall (5 … 50), a ten-rupee note on the board of the fair stall (10 … 100). All that was counted stays in sight. Each run opens with what one group is and closes with the whole run said in one breath. Covers the sheet\'s UKG Maths "Skip counting". Words, layout and times come from tools/build/skipcount.js and tools/build/skipcount-times.json: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.reduce((s, x) => s + x.duration, 0) / 1000} s); app/stages/${STAGE}.json`);
