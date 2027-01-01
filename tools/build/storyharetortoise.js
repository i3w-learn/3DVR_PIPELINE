#!/usr/bin/env node
/**
 * The Hare and the Tortoise (खरगोश और कछुआ), as a play on a sandy path at the edge of a wood.
 *
 *   node tools/build/storyharetortoise.js    writes app/stages/pagdandi.json
 *                                            and app/lessons/eng-lkg-story-hare-tortoise.json
 *
 * ## The one rule
 *
 * The race is always seen from the SIDE. One path runs across the picture, the
 * start on the child's left and the finish on the right, and the runners go
 * from left to right: at every moment it is plain who is ahead.
 *
 * ## What is here
 *
 * A clear morning after rain; the path with a red ribbon at its start, an old tree
 * with a hollow between its roots, a small bridge over a brook, and a garland of leaves and
 * flowers at its end. On it a hare and a tortoise, the same two from the first step to the last, and a
 * snail with a leaf for a flag. All of it is drawn and acted by `pagdandi`
 * (app/src/builders/pagdandi.js and its helpers), so the lesson has one object.
 *
 * ## The game ("Five flowers for the finish", app/src/builders/pagdandi-khel.js)
 *
 * After steps 2, 3, 5, 7 and 10 three picture cards rise. The right one becomes a flower and hangs in
 * the garland of the finish, where it stays. A question waits about seven seconds and is then answered by itself. Its
 * texts are GAME below: written, never spoken. In steps 6 and 7 every touch on the tortoise, or on the path before
 * him, cheers him on; he is at the finish on his word without it too.
 *
 * ## The voice
 *
 * The ten lines are as they were recorded, word for word: no line is new, no
 * clip changes and no step is shorter. The four voices say the same line at
 * different moments: tools/build/hare-times.json holds the second of each word that is
 * acted, for each language. If a clip is ever recorded again, read them again and change them there.
 * (Until December 2026 this was a toy play on a plain page: app/stages/daudpath.json and
 * app/src/builders/hareplay.js, which are kept.)
 */

import { musicOf } from '../lib/lesson-music.js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-story-hare-tortoise';
const STAGE = 'pagdandi';
const LANGS = ['en', 'hi', 'mr', 'or'];

/* ------------------------------------- the lines, the words written big and small -- */

const STEPS = [
  { act: 'hello', rows: ['THE HARE', 'AND THE TORTOISE'], hindi: 'खरगोश और कछुआ', least: 9000,
    say: { en: 'Hello kids! Let us hear a story. It is called The Hare and the Tortoise.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है खरगोश और कछुआ।' } },
  { act: 'fast', rows: ['FAST'], hindi: 'तेज़', least: 11000,
    say: { en: 'Once there was a hare. He could run very fast. He laughed at the tortoise. You are so slow!', hi: 'एक खरगोश था। वह बहुत तेज़ दौड़ता था। वह कछुए पर हँसा। तुम कितने धीमे हो!' } },
  { act: 'slow', rows: ['SLOW'], hindi: 'धीरे', least: 14000,
    say: { en: 'The tortoise walked slowly, step by step. He said, let us have a race!', hi: 'कछुआ धीरे-धीरे, एक-एक कदम चलता था। उसने कहा, चलो, दौड़ लगाते हैं!' } },
  { act: 'go', rows: ['GO!'], hindi: 'दौड़ो!', least: 9500,
    say: { en: 'Ready, steady, go! The race began. The hare ran far ahead.', hi: 'एक, दो, तीन, दौड़ो! दौड़ शुरू हुई। खरगोश बहुत आगे निकल गया।' } },
  { act: 'nap', rows: ['NAP'], hindi: 'झपकी', least: 16628,
    say: { en: 'The tortoise was far behind. I have time for a nap, said the hare. He lay down by the track and fell asleep.', hi: 'कछुआ बहुत पीछे था। खरगोश ने सोचा, मैं थोड़ा सो लेता हूँ। वह रास्ते के किनारे लेटकर सो गया।' } },
  { act: 'steady', rows: ['STEADY'], hindi: 'लगातार', least: 11000, long: 19000,
    say: { en: 'The tortoise did not stop. Slowly and steadily, he walked on, past the sleeping hare.', hi: 'कछुआ रुका नहीं। धीरे-धीरे, लगातार, वह सोते हुए खरगोश के पास से आगे निकल गया।' } },
  { act: 'finish', rows: ['FINISH'], hindi: 'मंज़िल', least: 12410, more: 0.8,
    say: { en: 'On and on he walked, and he reached the finish line!', hi: 'वह चलता रहा, चलता रहा, और मंज़िल तक पहुँच गया!' } },
  { act: 'late', rows: ['TOO LATE'], hindi: 'बहुत देर', least: 14500,
    say: { en: 'The hare woke up. He ran as fast as he could. But it was too late!', hi: 'खरगोश की नींद खुली। वह पूरी तेज़ी से दौड़ा। पर अब बहुत देर हो चुकी थी!' } },
  { act: 'winner', rows: ['WINNER'], hindi: 'विजेता', least: 9000, long: 11500,
    say: { en: 'The tortoise won the race! All the animals cheered for him.', hi: 'कछुआ दौड़ जीत गया! सब जानवरों ने उसके लिए तालियाँ बजाईं।' } },
  { act: 'moral', rows: ['SLOW AND', 'STEADY'], hindi: 'धीरे-धीरे, लगातार', least: 10000, more: 1.6,
    say: { en: 'Slow and steady wins the race. Do not show off, and never stop trying!', hi: 'धीरे-धीरे और लगातार चलने वाला ही जीतता है। घमंड मत करो, और कोशिश मत छोड़ो!' } },
];

/** Everything the game writes, in the order of LANGS. `cards` are the numbers of the pictures on textures/pagdandi_cards.jpg (tools/build/pagdandi-cards.js), `names` what stands under each, `right` the place of the right one in the row. */
const GAME = {
  asks: {
    fast: { ask: ['Who can run fast?', 'कौन तेज़ दौड़ता है?', 'कोण वेगाने धावतो?', 'କିଏ ଜୋରରେ ଦୌଡ଼େ?'], yes: ['Yes! The hare!', 'हाँ! खरगोश!', 'हो! ससा!', 'ହଁ! ଠେକୁଆ!'], cards: [1, 0, 2], right: 1 },
    slow: { ask: ['How does the tortoise walk?', 'कछुआ कैसे चलता है?', 'कासव कसं चालतं?', 'କଇଁଛ କେମିତି ଚାଲେ?'], yes: ['Yes! Slowly, step by step!', 'हाँ! धीरे-धीरे!', 'हो! हळूहळू!', 'ହଁ! ଧୀରେ ଧୀରେ!'], cards: [5, 4, 3], right: 2 },
    nap: { ask: ['What does the hare do?', 'खरगोश क्या करता है?', 'ससा काय करतो?', 'ଠେକୁଆ କ\'ଣ କରେ?'], yes: ['Yes! He sleeps!', 'हाँ! वह सोता है!', 'हो! तो झोपतो!', 'ହଁ! ସେ ଶୁଏ!'], cards: [6, 7, 8], right: 0 },
    finish: { ask: ['Who is at the finish first?', 'पहले कौन पहुँचा?', 'पहिलं कोण पोहोचलं?', 'ପ୍ରଥମେ କିଏ ପହଞ୍ଚିଲା?'], yes: ['Yes! The tortoise!', 'हाँ! कछुआ!', 'हो! कासव!', 'ହଁ! କଇଁଛ!'], cards: [0, 9, 1], right: 2 },
    moral: { ask: ['What helps us win?', 'जीतने के लिए क्या करें?', 'जिंकण्यासाठी काय करायचं?', 'ଜିତିବା ପାଇଁ କ\'ଣ କରିବା?'], yes: ['Yes! Keep trying!', 'हाँ! कोशिश करते रहो!', 'हो! प्रयत्न करत राहा!', 'ହଁ! ଚେଷ୍ଟା କରିଚାଲ!'], cards: [11, 10, 12], right: 1 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Hare', 'खरगोश', 'ससा', 'ଠେକୁଆ'], ['Tortoise', 'कछुआ', 'कासव', 'କଇଁଛ'], ['Snail', 'घोंघा', 'गोगलगाय', 'ଗେଣ୍ଡା'], ['Slowly', 'धीरे-धीरे', 'हळूहळू', 'ଧୀରେ ଧୀରେ'], ['He flies', 'उड़कर', 'उडून', 'ଉଡ଼ି ଉଡ଼ି'],
    ['He jumps', 'कूदकर', 'उडी मारून', 'ଡେଇଁ ଡେଇଁ'], ['Sleeps', 'सोता है', 'झोपतो', 'ଶୁଏ'], ['Eats', 'खाता है', 'खातो', 'ଖାଏ'], ['Swims', 'तैरता है', 'पोहतो', 'ପହଁରେ'], ['Frog', 'मेंढक', 'बेडूक', 'ବେଙ୍ଗ'],
    ['Try', 'कोशिश', 'प्रयत्न', 'ଚେଷ୍ଟା'], ['Sleep', 'सोना', 'झोप', 'ଶୋଇବା'], ['Show off', 'घमंड', 'बढाई', 'ଅହଙ୍କାର'],
  ],
};
/** When it is the child's turn, for each language: after the voice, and after what they do when the line is over. */
const TURN = { fast: (a) => a.slowEnd + 1.9, slow: () => 13.2, nap: (a) => a.asleep + 3.4, finish: (a) => a.reach + 5.1, moral: () => 8.9 };
/** The cards rise, there are about seven seconds to choose, then the flower flies. */
const PLAY = 1.35 + 6.6 + 4.5;

const TIMES = JSON.parse(await fs.readFile(new URL('./hare-times.json', import.meta.url), 'utf8'));
const tables = await loadTables(), file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const r2 = (n) => Math.round(n * 100) / 100, yours = (one, i) => (TURN[one.act] ? Object.fromEntries(LANGS.map((lang) => [lang, r2(TURN[one.act](TIMES[lang][i]))])) : undefined);
/** How long a step runs: as long as before, or longer where a question waits or an act needs its time. */
const lengthOf = (one, i) => Math.round(Math.max(one.least, one.long ?? 0, TURN[one.act] ? Math.ceil((Math.max(...Object.values(yours(one, i))) + PLAY + (one.more ?? 0)) * 10) * 100 : 0));
STEPS.forEach((one, i) => step(one.say, lengthOf(one, i), { show: ['hareTortoise'] }));
const game = (act) => { const a = GAME.asks[act]; return a && { right: a.right, cards: a.cards, ...Object.fromEntries(LANGS.map((lang, l) => [lang, { ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) }])) }; };

/** How long each clip is, in seconds: no act may wait for a word that a clip does not have. */
const long = (lang, i) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, steps[i].audio)], { encoding: 'utf8' }));
const plan = { steps: STEPS.map(({ act, rows, hindi }, i) => {
  const at = Object.fromEntries(LANGS.map((lang) => [lang, TIMES[lang][i]])), voice = Object.fromEntries(LANGS.map((lang) => [lang, Math.round(long(lang, i) * 100) / 100]));
  for (const lang of LANGS) for (const [name, v] of Object.entries(at[lang])) for (const t of [v].flat()) if (!(t >= 0 && t < voice[lang])) throw new Error(`step ${i + 1}, ${lang}: "${name}" at ${t} s, but the clip is ${voice[lang]} s long`);
  const turn = yours(STEPS[i], i); for (const lang of LANGS) if (turn && turn[lang] < voice[lang] + 0.3) throw new Error(`step ${i + 1}, ${lang}: the question would come while the voice speaks`);
  return { act, rows, hindi, length: steps[i].duration / 1000, at, voice, yours: turn, game: game(act) };
}) };

const stage = {
  id: STAGE,
  _comment: 'A sandy path along the edge of a wood on a clear morning, for the story "The Hare and the Tortoise": the start on the left, the finish on the right. Path, grass, trees, brook, bridge, hills and sky are all the play\'s own (app/src/builders/pagdandi.js and its helpers), and so is how the light goes from morning to evening. WRITTEN BY tools/build/storyharetortoise.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.4, _comment: 'Only for the shine in eyes, on the shell and on wet stone: the sky that is seen is the play\'s.' },
  sun: { position: '-4.9 4.7 3.7', color: '#ffe9c0', intensity: 4, _comment: 'The morning sun, from the left and from the child\'s side, so that faces are in it.' },
  light: { sky: '#b4cdf8', ground: '#b9b070', intensity: 0.86 },
  shadows: true,
  shadow: { extent: 4.4, mapSize: 2048, centre: '0.4 0.7 -2.6', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-lkg-story-hare-tortoise'),
  notes:
    'The Hare and the Tortoise as a play on a sandy path at the edge of a wood, the race always seen from the side: start on the left, finish on the right, so it is plain at every moment who is ahead (app/src/builders/pagdandi.js and its helpers). ' +
    'The two come from both sides and bow; the hare bounds across and back and laughs; the tortoise sets one foot before the other and asks for a race; a snail lifts its leaf: ready, steady, go; far ahead the hare makes a bed of leaves under the old tree and sleeps; the tortoise goes past him on tiptoe, over the bridge and over the line, and a mynah lets a garland fall round his neck; the hare wakes too late; squirrels, frogs, a hedgehog and the mynah cheer, and the hare brings him a flower; and in the evening they go home together. ' +
    'After steps 2, 3, 5, 7 and 10 three picture cards ask one small thing; each right answer hangs a flower into the garland of the finish, and a question nobody answers is answered by itself. In steps 6 and 7 the child cheers the tortoise on by touching him. ' +
    'In every step things answer a touch. The acts go by the second of each spoken word in each of the four languages (tools/build/hare-times.json). ' +
    'Covers the sheet\'s LKG English "Story: The Hare and the Tortoise" and UKG Hindi "कहानी: खरगोश और कछुआ". Place, words and times come from tools/build/storyharetortoise.js: change them there.',
  objects: [{ id: 'hareTortoise', build: 'pagdandi', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }],
  steps,
};

// What is said cannot change, and no step may be shorter than it was.
steps.forEach((s, i) => { const before = old?.steps?.[i]; if (s.duration < STEPS[i].least || (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio || s.duration < before.duration))) throw new Error(`step ${i + 1} would change what is said, or be shorter`); });
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
