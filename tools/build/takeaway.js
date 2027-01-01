#!/usr/bin/env node
/**
 * Lay out "Take away: frogs on the pond" (LKG maths, taking away with objects up to 5).
 *
 *   node tools/build/takeaway.js     writes app/stages/talaiya.json and app/lessons/math-lkg-take-away-frogs.json
 *
 * ## The frogs' evening concert
 *
 * A lotus pond at the edge of the rice fields after the rain, and the sun goes down behind the reeds. Five great lotus leaves lie in one row before the child, and on them sit
 * five green frogs, wet and shining, each a little different. Bittu, a small boy with rolled-up trousers, sits on the landing stage and wants to count them.
 *
 * Taking away is SEEN: whoever goes crouches, leaps, and is gone in the water; the empty leaf rocks and stays, so one sees who is missing. Those who stay do not move from their leaf.
 * The sum stands in figures over the water, and its answer comes only when it has happened.
 *
 *   1      the frogs climb on to their leaves                      TAKE AWAY
 *   2 3 4  five sit; two leap away; 5 - 2 = 3                      a golden evening
 *   5 6 7  one came back: four sit; three leap away; 4 - 3 = 1     the sun goes down
 *   8 9 10 all are back; one goes; 5 - 1 = 4                       the moon
 *
 * How many sit there at which moment is worked out by app/src/builders/talaiya-ginti.js and proved by tools/test/talaiya-ginti.test.js. When each number is spoken stands in
 * tools/build/takeaway-times.json; every act goes by that file. What is said and its recordings are the lesson's own: they are read out of the lesson file as it stands and
 * written back (checked below). No step is shorter than it was. The land of the lesson before this one (app/stages/frogpond.json) is left as it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { SUMS, ACTS, CROUCH, FLIGHT, FREE, NEXT, WAIT } from '../../app/src/builders/talaiya-ginti.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-take-away-frogs', STAGE = 'talaiya', LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step was before; it never gets shorter. */
const LEAST = [7.5, 6.5, 7.0, 7.5, 6.5, 7.0, 7.5, 8.0, 7.0, 7.5];
/** The hour of the evening at the end of each step (app/src/builders/talaiya-ghadi.js); it begins where the last one ended. */
const HOURS = [0.928, 0.933, 0.938, 0.943, 0.952, 0.965, 0.985, 1.08, 1.36, 1.44, 1.56];
const TIMES = JSON.parse(await fs.readFile(new URL('./takeaway-times.json', import.meta.url), 'utf8')), run = promisify(execFile), two = (v) => Math.round(v * 100) / 100;
const CLIPS = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`)]).then(({ stdout }) => two(Number(stdout)))))));
/** What is asked after each sum: written, not spoken. `cards`: the three numbers, `right`: which one fits. */
const CARDS = [[3, 2, 5], [1, 3, 4], [4, 1, 5]];
const SAY = {
  en: { ask: 'How many are left?', yes: (n) => `Yes! ${n}!`, wrong: 'Count the frogs once more!' },
  hi: { ask: 'कितने बचे?', yes: (n) => `हाँ! ${n}!`, wrong: 'मेंढकों को फिर से गिनो!' },
  mr: { ask: 'किती उरले?', yes: (n) => `हो! ${n}!`, wrong: 'बेडूक पुन्हा मोजा!' },
  or: { ask: 'କେତେ ରହିଲେ?', yes: (n) => `ହଁ! ${n}!`, wrong: 'ବେଙ୍ଗମାନଙ୍କୁ ଆଉଥରେ ଗଣ!' },
};
/** The free round after the last sum: here the frogs wait for the answer, and then they do it. */
const FREE_CARDS = [2, 3, 4], ASK_FREE = { en: '5 take away 2?', hi: '5 में से 2 गए, कितने बचेंगे?', mr: '5 मधून 2 गेले, किती उरतील?', or: '5 ରୁ 2 ଗଲେ, କେତେ ରହିବେ?' };
/** The slow count after the line: when the first is counted, and how long one takes. */
const EACH = 0.66, RED = 0.5, perLang = (fn) => Object.fromEntries(LANGS.map((l, q) => [l, two(fn(l, q))]));
const steps_ = ACTS.map(({ act, sum }, i) => {
  const at = TIMES[`s${String(i + 1).padStart(2, '0')}`], clip = (q) => CLIPS[i][q], s = { act, sum, at, from: HOURS[i], to: HOURS[i + 1] }; let length = Math.max(LEAST[i], Math.max(...CLIPS[i]) + 1);
  if (act === 'count') { s.count = perLang((l, q) => Math.max(clip(q) + 0.15, at.all[l] + 0.9)); s.each = EACH; length = Math.max(length, Math.max(...Object.values(s.count)) + SUMS[sum].a * EACH + 0.9); }
  /* whoever goes waits a little: a child may choose. The last one is gone 1.2 seconds before the step ends */ if (act === 'take') length = Math.max(length, Math.max(...Object.values(at.go)) + WAIT + (SUMS[sum].b - 1) * NEXT + CROUCH + FLIGHT + 1.3);
  if (act === 'sum') { /* those who are left are counted in red, and only then the answer stands there */ s.red = perLang((l) => at.left[l] + 0.15); s.redEach = RED; at.show = perLang((l) => s.red[l] + SUMS[sum].left * RED + 0.1); s.yours = perLang((l, q) => Math.max(clip(q) + 0.9, at.show[l] + 1.5)); s.game = { cards: CARDS[sum], right: CARDS[sum].indexOf(SUMS[sum].left), ...Object.fromEntries(LANGS.map((l) => [l, { ask: SAY[l].ask, yes: SAY[l].yes(SUMS[sum].left), wrong: SAY[l].wrong }])) }; length = Math.max(length, Math.max(...Object.values(s.yours)) + 1.35 + 6.4 + 4.5); }
  if (i === 9) { s.first = Math.ceil(length * 10) / 10; s.free = { cards: FREE_CARDS, right: FREE_CARDS.indexOf(FREE.left), ...Object.fromEntries(LANGS.map((l) => [l, { ask: ASK_FREE[l], yes: SAY[l].yes(FREE.left), wrong: SAY[l].wrong }])) }; length = s.first + 13; }
  if (i % 3 === 0) s.croak = 5.7; return { number: i + 1, ...s, length: Math.ceil(length * 10) / 10 };
});
const plan = { steps: steps_ };

const stage = {
  id: STAGE,
  _comment: 'A lotus pond at the edge of the rice fields in the evening, for "Take away: frogs on the pond". Sky, land, water, leaves, frogs and the boy are the play\'s own (app/src/builders/talaiya.js and its helpers), because they change with the hour; the play also turns the colour, the strength and the direction of these lights and puts them back when it ends. WRITTEN BY tools/build/takeaway.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: 'Only for a little shine in eyes and wet things: the sky that is seen is the play\'s.' },
  sun: { position: '5 4 -3', color: '#ffdca8', intensity: 3, _comment: 'Turned by the play with the hour.' },
  light: { sky: '#cfe0f4', ground: '#7f7a4a', intensity: 1.2 },
  fog: { color: '#d9c8a4', near: 200, far: 2000 },
  shadows: true, shadow: { extent: 2.6, mapSize: 2048, centre: '-0.1 0.8 -1.7', contact: 0 },
  start: { position: '0 1.12 0', facing: 0 }, props: [],
};
const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')); if (old.steps.length !== plan.steps.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${plan.steps.length} here`);
const SAYS = ['Hello kids! Today we will take away.', null, null, '5 take away 2 leaves 3.', null, null, null, null, null, null]; SAYS.forEach((say, i) => { if (say && old.steps[i].script.en !== say) throw new Error(`step ${i + 1}: the lesson says "${old.steps[i].script.en}"`); });
/** The numbers that are said must be those that are shown. */
old.steps.forEach(({ script }, i) => { const { act, sum } = ACTS[i]; if (sum < 0) return; const { a, b, left } = SUMS[sum], must = act === 'count' ? [a] : act === 'take' ? [b] : [a, b, left]; for (const l of LANGS) { const said = (script[l].match(/\d/g) ?? []).map(Number); if (said.join() !== must.join()) throw new Error(`step ${i + 1}, ${l}: "${script[l]}" does not say ${must.join(', ')}`); } });
const play = { id: 'frogPond', build: 'talaiya', contact: false, sound: 'frog.mp3', params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => ({ duration: Math.round(plan.steps[i].length * 1000), script: was.script, audio: was.audio, show: [play.id] }));
const lesson = { id: LESSON, template: old.template, stage: STAGE, music: musicOf('math-lkg-take-away-frogs'), notes: 'An evening at a lotus pond beside the rice fields. Five wet green frogs sit on five great lotus leaves in one row; Bittu, a small boy on the landing stage, counts them with his finger. Two leap into the water and are gone (5 - 2 = 3); one comes back, three leap away (4 - 3 = 1); all come back, one goes (5 - 1 = 4). The empty leaves stay. The child may touch a frog to send it away, never more than the number said, and after each sum finds the card that says how many are left. The place is app/stages/talaiya.json, the play app/src/builders/talaiya.js, the counting app/src/builders/talaiya-ginti.js with its test tools/test/talaiya-ginti.test.js. When each number is spoken stands in tools/build/takeaway-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/takeaway.js: change them there.', objects: [play], steps };
for (const [i, s] of steps.entries()) if (s.duration < LEAST[i] * 1000) throw new Error(`step ${i + 1} would be shorter than it was`);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${steps.map((s) => s.duration).join(' ')}`);
