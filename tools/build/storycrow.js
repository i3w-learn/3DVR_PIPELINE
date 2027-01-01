#!/usr/bin/env node
/**
 * The Thirsty Crow (प्यासा कौआ) as a small film in a village well yard in the heat of May,
 * and its place.
 *
 *   node tools/build/storycrow.js    writes app/stages/dopahar.json
 *                                    and app/lessons/eng-lkg-story-thirsty-crow.json
 *
 * The place and the play are app/src/builders/dopahar.js and its helpers: a broken mud wall,
 * a dry tap, an old stone, and in the half shade the clay pot. A piece is broken out of the
 * front of the pot, so that a child sees the water in it, how low it stands, and later how
 * each pebble makes it come up. A squirrel, thirsty too, looks on.
 *
 *   1 hello    he sits on the wall, bows, and greets with one wing
 *   2 HOT      the sun swells, the air swims, a leaf falls and curls; he pants
 *   3 THIRSTY  to the tap: one drop, gone; to the trough: dust; he looks at the child
 *   4 POT      a glint calls him; he lands on the rim and looks in
 *   5 LOW      he stretches, and stretches; his beak does not reach the water
 *   6 THINK    he walks up and down on the old wall, scratches his head, and sees the pebbles
 *   7 PLOP     one pebble, and another, and another; every touch on a pebble is one more
 *   8 UP       one on each "plop" and each "up", until the water stands at the top
 *   9 DRINK    he drinks, head up, head down; the squirrel too; the first cloud
 *  10 HAPPY    caw, caw! once round the tree and back
 *  11 NEVER GIVE UP  evening; he gives the child a shining pebble
 *
 * After steps 3, 5, 6, 9 and 11 one small thing is asked (GAME; dopahar-khel.js).
 *
 * The story is SPOKEN, in four languages, and every act lies on its spoken word: when each
 * word is said stands in tools/build/crow-times.json, and nowhere else.
 *
 * (An older play of this lesson, storycrow.js on the page pyasakaua.json, is still there; this
 * lesson no longer uses it.)
 *
 * What the voice says is written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/ (keyed by the English). A clip is named after its step.
 */

import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-story-thirsty-crow';
const STAGE = 'dopahar';
const LANGS = ['en', 'hi', 'mr', 'or'];

/** What is said, the act that plays it, the word that stands in the sky, and the least a step lasts (seconds). */
const STEPS = [
  { act: 'hello', least: 8.5, word: ['THE THIRSTY CROW', 'प्यासा कौआ'], at: 'name', say: { en: 'Hello kids! Let us hear a story. It is called The Thirsty Crow.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है प्यासा कौआ।' } },
  { act: 'hot', least: 8, word: ['HOT', 'गर्मी'], at: 'hot', say: { en: 'It was a hot summer day. The sun was very hot, and the ground was dry.', hi: 'गर्मी का दिन था। सूरज बहुत तेज़ था, और ज़मीन सूखी थी।' } },
  { act: 'thirsty', least: 12, word: ['THIRSTY', 'प्यासा'], at: 'thirsty', say: { en: 'A crow was very thirsty. He flew here and there, looking for water.', hi: 'एक कौआ बहुत प्यासा था। वह पानी ढूँढ़ते हुए इधर-उधर उड़ा।' } },
  { act: 'pot', least: 9, word: ['POT', 'घड़ा'], at: 'pot', say: { en: 'At last, he saw a pot of water. He flew down and sat on the pot.', hi: 'आख़िर में उसे पानी का एक घड़ा दिखा। वह उड़कर घड़े पर बैठ गया।' } },
  { act: 'low', least: 10, word: ['LOW', 'नीचे'], at: 'low', say: { en: 'But the water was low, at the bottom of the pot. His beak could not reach it.', hi: 'पर पानी बहुत नीचे, घड़े की तली में था। उसकी चोंच पानी तक नहीं पहुँची।' } },
  { act: 'think', least: 10, word: ['THINK', 'सोचो'], at: 'think', say: { en: 'The crow did not give up. He thought and thought. Then he saw some pebbles.', hi: 'कौए ने हार नहीं मानी। उसने सोचा और सोचा। फिर उसे कुछ कंकड़ दिखे।' } },
  { act: 'plop', least: 11, word: ['PLOP!', 'छपाक!'], at: 'plop', say: { en: 'He picked up a pebble and dropped it into the pot. Plop! Then another, and another.', hi: 'उसने एक कंकड़ उठाया और घड़े में डाल दिया। छपाक! फिर एक और, और एक और।' } },
  { act: 'up', least: 9.5, word: ['UP', 'ऊपर'], at: 'up1', say: { en: 'Plop, plop, plop! Slowly, the water came up, up, up!', hi: 'छपाक, छपाक, छपाक! धीरे-धीरे पानी ऊपर, ऊपर, ऊपर आ गया!' } },
  { act: 'drink', least: 9.5, word: ['DRINK', 'पियो'], at: 'drank', say: { en: 'Now the water was at the top. The crow drank the cool water.', hi: 'अब पानी ऊपर आ गया था। कौए ने ठंडा पानी पिया।' } },
  { act: 'happy', least: 9, word: ['HAPPY', 'खुश'], at: 'happy', say: { en: 'The crow was happy. Caw, caw! He flew away.', hi: 'कौआ खुश हो गया। काँव, काँव! वह उड़ गया।' } },
  { act: 'never', least: 10, word: ['NEVER GIVE UP', 'हार मत मानो'], at: 'never', say: { en: 'Think and try. Never give up! Where there is a will, there is a way.', hi: 'सोचो और कोशिश करो। कभी हार मत मानो! जहाँ चाह, वहाँ राह।' } },
];

/**
 * What is asked. Each sentence in LANGS' order: English, Hindi, Marathi, Odia. `cards`: which pictures (their number is
 * their place in `names` and on textures/dopahar_cards.jpg); `right`: the place in the row; `when`: the second at which the
 * act is over and the question begins, from the times of the step's words.
 */
const GAME = {
  asks: {
    3: { when: () => 11.1, cards: [1, 0, 2], right: 1, ask: ['What does the crow need?', 'कौए को क्या चाहिए?', 'कावळ्याला काय हवं आहे?', 'କାଉକୁ କ\'ଣ ଦରକାର?'], yes: ['Water! He is thirsty.', 'पानी! वह प्यासा है।', 'पाणी! तो तहानलेला आहे.', 'ପାଣି! ତାକୁ ଶୋଷ ଲାଗୁଛି।'] },
    5: { when: (w) => w('reach') + 3.0, cards: [3, 4, 5], right: 0, ask: ['Where is the water?', 'पानी कहाँ है?', 'पाणी कुठे आहे?', 'ପାଣି କେଉଁଠି ଅଛି?'], yes: ['Yes! It is very low.', 'हाँ! बहुत नीचे है।', 'हो! खूप खाली आहे.', 'ହଁ! ବହୁତ ତଳେ ଅଛି।'] },
    6: { when: (w) => Math.max(w('pebbles') - 0.2, w('again') + 1.13) + 2.9, cards: [7, 8, 6], right: 2, ask: ['What can help him?', 'उसके काम क्या आएगा?', 'त्याला कशाची मदत होईल?', 'କେଉଁଟା ତାକୁ ସାହାଯ୍ୟ କରିବ?'], yes: ['Yes! The pebbles!', 'हाँ! कंकड़!', 'हो! खडे!', 'ହଁ! ଗୋଡ଼ି!'] },
    9: { when: (w) => w('drank') + 4.7, cards: [9, 6, 10], right: 1, ask: ['Why did the water come up?', 'पानी ऊपर क्यों आया?', 'पाणी वर का आलं?', 'ପାଣି ଉପରକୁ କାହିଁକି ଆସିଲା?'], yes: ['The pebbles pushed it up!', 'कंकड़ों ने पानी ऊपर किया!', 'खड्यांमुळे पाणी वर आलं!', 'ଗୋଡ଼ି ଯୋଗୁଁ ପାଣି ଉପରକୁ ଆସିଲା!'] },
    11: { when: (w) => Math.max(w('way') - 0.35, w('will') + 0.75) + 3.2, cards: [11, 12, 13], right: 0, ask: ['It is hard. What do we do?', 'काम मुश्किल है। हम क्या करें?', 'काम अवघड आहे. काय करायचं?', 'କାମଟି କଷ୍ଟ। ଆମେ କ\'ଣ କରିବା?'], yes: ['Yes! We try again!', 'हाँ! हम फिर कोशिश करेंगे!', 'हो! आपण पुन्हा प्रयत्न करू!', 'ହଁ! ଆମେ ପୁଣି ଚେଷ୍ଟା କରିବା!'] },
  },
  wrong: ['Good try! Look once more.', 'अच्छी कोशिश! फिर से देखो।', 'छान प्रयत्न! पुन्हा बघ.', 'ଭଲ ଚେଷ୍ଟା! ଆଉ ଥରେ ଦେଖ।'],
  /** In steps 7 and 8, when the story has done its part. */
  hint: ['Touch a pebble! Drop it in!', 'कंकड़ छुओ, पानी में डालो!', 'खड्याला हात लाव, पाण्यात टाक!', 'ଗୋଡ଼ିକୁ ଛୁଅଁ, ପାଣିରେ ପକାଅ!'],
  names: [['water', 'पानी', 'पाणी', 'ପାଣି'], ['bread', 'रोटी', 'पोळी', 'ରୁଟି'], ['hat', 'टोपी', 'टोपी', 'ଟୋପି'], ['low', 'नीचे', 'खाली', 'ତଳେ'], ['high', 'ऊपर', 'वर', 'ଉପରେ'], ['no water', 'पानी नहीं', 'पाणी नाही', 'ପାଣି ନାହିଁ'], ['pebbles', 'कंकड़', 'खडे', 'ଗୋଡ଼ି'], ['leaf', 'पत्ता', 'पान', 'ପତ୍ର'], ['feather', 'पंख', 'पीस', 'ପର'], ['rain', 'बारिश', 'पाऊस', 'ବର୍ଷା'], ['tap', 'नल', 'नळ', 'କଳ'], ['try again', 'फिर कोशिश', 'पुन्हा प्रयत्न', 'ପୁଣି ଚେଷ୍ଟା'], ['give up', 'हार मानना', 'हार मानणे', 'ହାର ମାନିବା'], ['cry', 'रोना', 'रडणे', 'କାନ୍ଦିବା']],
};
/** The child has this long to choose; in its last four and a half seconds the right card lights by itself. */
const TURN = 11;

/** When each word is spoken, and how long each clip is. */
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'crow-times.json'), 'utf8'));
const r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
const wordAt = (n, lang) => (name) => { const v = TIMES[`s${two(n)}`][name]; return v[lang] ?? v.en; }, latest = (n, of) => Math.max(...LANGS.map((lang) => of(wordAt(n, lang))));
/** The story's part of a step lasts as long as the step always did, and at least until its longest clip has been heard and a breath more. */
const storyOf = (n) => Math.max(STEPS[n - 1].least, Math.max(...HEARD[n - 1]) + 1.4);
/** When the question of step `n` begins, by language; and what is asked. */
const yours = (n) => GAME.asks[n] && Object.fromEntries(LANGS.map((lang) => [lang, r2(GAME.asks[n].when(wordAt(n, lang)))]));
const said = (of) => Object.fromEntries(LANGS.map((lang, l) => [lang, of(l)]));
const game = (n) => { const a = GAME.asks[n]; if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: Object.fromEntries(a.cards.map((k) => [k, GAME.names[k][l]])) })) }; return n === 7 || n === 8 ? said((l) => ({ hint: GAME.hint[l] })) : undefined; };
/** Then come the question, or the time to play with the pebbles, or his way round the tree. */
const lengthOf = (n) => r2(Math.max(storyOf(n), GAME.asks[n] ? Math.max(...Object.values(yours(n))) + TURN : 0, n === 7 ? latest(n, (w) => w('third')) + 9 : n === 8 ? latest(n, (w) => w('up3')) + 11.5 : n === 10 ? latest(n, (w) => w('away')) + 7 : 0));

const stage = {
  id: STAGE,
  _comment:
    'A village well yard in the great heat of May, for the story "The Thirsty Crow". Ground, wall, tap, stone, pot, trees, fields and sky are all the play\'s own ' +
    '(app/src/builders/dopahar.js and its helpers), and so is how the light changes. WRITTEN BY tools/build/storycrow.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: 'Only for the shine in eyes, on feathers and on water: the sky that is seen is the play\'s.' },
  sun: { position: '5.2 5.0 -2.0', color: '#ffedcf', intensity: 3.7, _comment: 'A high white sun from the right and a little from behind, so that shadows fall long to the left and towards the child; a warm light from the front (dopahar.js) keeps faces clear.' },
  light: { sky: '#bcd2f2', ground: '#c98f56', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 3.6, mapSize: 2048, centre: '0.9 0.4 -1.9', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ act, word, at }, i) => ({ number: i + 1, act, word, length: lengthOf(i + 1), story: r2(storyOf(i + 1)), yours: yours(i + 1), game: game(i + 1), at: { ...TIMES[`s${two(i + 1)}`] }, wordAt: TIMES[`s${two(i + 1)}`][at], clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])) })) };
const play = { id: 'crowPlay', build: 'dopahar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-lkg-story-thirsty-crow'),
  notes:
    'The Thirsty Crow, one beat of the story a step, as one small film in a village well yard in the heat of May (app/stages/dopahar.json, app/src/builders/dopahar.js). ' +
    'A house crow greets from a broken mud wall; it is hot; he flies to the tap (one drop) and to the trough (dust); a glint shows him the clay pot; he sits on its rim, and however far he stretches, his beak does not reach the water. ' +
    'A piece is broken out of the front of the pot, so that the child sees how low the water stands, and how it comes up with every pebble. A squirrel, thirsty too, looks on and helps. The last step is the moral: never give up. ' +
    'Each act lies on its spoken word in every language (tools/build/crow-times.json). In every step the crow, the squirrel, the tap, the leaves, the dust and the pot answer when they are touched; in steps 7 and 8 each pebble that is touched is dropped into the pot and lifts the water. After steps 3, 5, 6, 9 and 11 three cards ask one small thing. ' +
    'Covers the sheet\'s LKG English "Story: The Thirsty Crow" and LKG/UKG Hindi "कहानी: प्यासा कौआ". Words, layout and times come from tools/build/storycrow.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
