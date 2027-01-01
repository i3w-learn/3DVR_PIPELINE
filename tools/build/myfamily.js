#!/usr/bin/env node
/**
 * Lay the "my family" lesson out: Meena shows her family in the sitting room of her home, in the last warm sun of the day.
 *
 *   node tools/build/myfamily.js     writes app/stages/kutumb.json and app/lessons/evs-nur-my-family.json
 *
 * Meena is alone, waves, and shows the large empty frame on the wall. Then one after the other they come out of the court on the
 * right, right up to the child, and each does one thing with her:
 *   mother       flowers in her arm; she takes Meena's cheek in her hand and strokes her hair;
 *   father       lifts her high, turns once with her, and she sits on his arm;
 *   grandmother  has strung jasmine, puts it into her hair, and lays her hand on her head;
 *   grandfather  lets his paper sink, looks over his glasses, winks, and has a sweet in his pocket;
 *   Raju         runs in with a paper plane, throws it, stumbles into her arms and catches it again;
 *   Rani         shows how much taller she is, and they play a clapping game;
 *   the baby     sits on the sofa behind a cushion that falls; he claps, topples softly, and laughs.
 * Each then goes home, onto the sofa or behind it: the group grows until all are there. Light goes over them, a picture is taken, and it hangs in the
 * large frame; they blow kisses; and a second frame waits, empty: who is in YOUR family?
 * After steps 4, 6, 7, 8 and 9 one small thing is asked (GAME); it is written, never spoken.
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below. When a word is
 * said, in each language, stands in tools/build/family-times.json; every act goes by that. tools/build/myhome.js says two of these sentences too (steps 8
 * and 9, by their place in the list): their order stays.
 *
 * People, room and what they do: app/src/builders/kutumb.js and its helpers. Shapes and pictures: tools/build/kutumb-make.js, kutumb-ghar-pictures.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-nur-my-family', STAGE = 'kutumb', LANGS = ['en', 'hi', 'mr', 'or'];
/** No step is ever shorter than this (seconds). */
const LEAST = [9, 8, 7, 7, 7, 7.5, 8, 9, 9, 10];
/** A question takes this long: the cards rise, a child looks and chooses, the right one lights by itself, a picture flies into its frame. */
const PLAY = 1.35 + 5.4 + 4.5;
const TIMES = JSON.parse(await fs.readFile(new URL('./family-times.json', import.meta.url), 'utf8'));

/** The steps: the word that stands there, how long the act is, what is said (English and Hindi; the other languages keep what they have). */
const STEPS = [
  { word: 'MY FAMILY', hindi: 'मेरा परिवार', long: 9.2, say: { en: 'Hello kids! I am Meena. Come, meet my family.', hi: 'नमस्ते बच्चो! मैं मीना हूँ। आओ, मेरे परिवार से मिलो।' } },
  { word: 'MOTHER', hindi: 'माँ', long: 9.6, say: { en: 'This is my mother.', hi: 'यह मेरी माँ हैं।' } },
  { word: 'FATHER', hindi: 'पिता', long: 13.5, say: { en: 'This is my father.', hi: 'यह मेरे पिता हैं।' } },
  { word: 'GRANDMOTHER', hindi: 'दादी', long: 8.6, say: { en: 'This is my grandmother.', hi: 'यह मेरी दादी हैं।' } },
  { word: 'GRANDFATHER', hindi: 'दादा', long: 12.2, say: { en: 'This is my grandfather.', hi: 'यह मेरे दादा हैं।' } },
  { word: 'BROTHER', hindi: 'भाई', long: 8, say: { en: 'This is my brother, Raju.', hi: 'यह मेरा भाई राजू है।' } },
  { word: 'SISTER', hindi: 'बहन', long: 8.6, say: { en: 'This is my big sister, Rani.', hi: 'यह मेरी बड़ी बहन रानी है।' } },
  { word: 'BABY', hindi: 'मुन्ना', long: 9, say: { en: 'This is our baby. He is sitting on the sofa.', hi: 'यह हमारा मुन्ना है। वह सोफ़े पर बैठा है।' } },
  { word: 'MY FAMILY', hindi: 'मेरा परिवार', long: 9, say: { en: 'This is my family. We all live together.', hi: 'यह मेरा परिवार है। हम सब साथ रहते हैं।' } },
  { word: 'MY FAMILY', hindi: 'मेरा परिवार', long: 11, say: { en: 'I love my family. Who is in your family?', hi: 'मुझे अपने परिवार से बहुत प्यार है। तुम्हारे परिवार में कौन-कौन है?' } },
];
/** Who is on which card, by the place in the list (WHO in app/src/builders/kutumb-acts.js). */
const WHO = ['meena', 'mother', 'father', 'dadi', 'dada', 'raju', 'rani', 'baby'];
/** The game, by the number of the step. `cards`: whose faces are shown, from the left; `right`: which of them it is; `from`: the second at which it is asked. Every sentence is written on the screen, never spoken. */
const GAME = {
  names: { en: ['Meena', 'Mother', 'Father', 'Grandma', 'Grandpa', 'Raju', 'Rani', 'Baby'], hi: ['मीना', 'माँ', 'पिता', 'दादी', 'दादा', 'राजू', 'रानी', 'मुन्ना'], mr: ['मीना', 'आई', 'वडील', 'आजी', 'आजोबा', 'राजू', 'राणी', 'बाळ'], or: ['ମୀନା', 'ମା', 'ବାପା', 'ଜେଜେମା', 'ଜେଜେବାପା', 'ରାଜୁ', 'ରାଣୀ', 'ଛୁଆ'] },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  4: { from: 6.6, cards: ['dadi', 'baby', 'father'], right: 0, ask: { en: 'Who is this?', hi: 'यह कौन हैं?', mr: 'या कोण आहेत?', or: 'ଏ କିଏ?' }, yes: { en: 'Yes! Grandma!', hi: 'हाँ! दादी!', mr: 'हो! आजी!', or: 'ହଁ! ଜେଜେମା!' } },
  6: { from: 6.4, cards: ['rani', 'raju', 'dada'], right: 1, ask: { en: 'Who has the plane?', hi: 'जहाज़ किसके पास है?', mr: 'विमान कोणाकडे आहे?', or: 'ଉଡ଼ାଜାହାଜ କାହା ପାଖରେ?' }, yes: { en: 'Yes! Raju!', hi: 'हाँ! राजू!', mr: 'हो! राजू!', or: 'ହଁ! ରାଜୁ!' } },
  7: { from: 7.5, cards: ['meena', 'mother', 'rani'], right: 2, ask: { en: 'Who is the big sister?', hi: 'बड़ी बहन कौन है?', mr: 'मोठी बहीण कोण?', or: 'ବଡ଼ ଭଉଣୀ କିଏ?' }, yes: { en: 'Yes! Rani!', hi: 'हाँ! रानी!', mr: 'हो! राणी!', or: 'ହଁ! ରାଣୀ!' } },
  8: { from: 7.4, cards: ['father', 'baby', 'mother'], right: 1, ask: { en: 'Who sits on the sofa?', hi: 'सोफ़े पर कौन बैठा है?', mr: 'सोफ्यावर कोण बसले?', or: 'ସୋଫାରେ କିଏ ବସିଛି?' }, yes: { en: 'Yes! The baby!', hi: 'हाँ! मुन्ना!', mr: 'हो! बाळ!', or: 'ହଁ! ଛୁଆ!' } },
  9: { from: 7.2, cards: ['dada', 'raju', 'mother'], right: 0, ask: { en: 'Who is missing?', hi: 'कौन छिप गया?', mr: 'कोण लपले?', or: 'କିଏ ଲୁଚିଗଲେ?' }, yes: { en: 'Yes! Grandpa!', hi: 'हाँ! दादा!', mr: 'हो! आजोबा!', or: 'ହଁ! ଜେଜେବାପା!' } },
};
const gameOf = (n) => { const g = GAME[n]; return g ? { cards: g.cards.map((w) => WHO.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) } : undefined; }, lengthOf = (i) => Math.max(LEAST[i], GAME[i + 1] ? Math.ceil((GAME[i + 1].from + PLAY) * 10) / 10 : STEPS[i].long);

const plan = { steps: STEPS.map(({ word, hindi }, i) => ({ word, hindi, length: lengthOf(i), at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...(GAME[i + 1] ? { yours: Object.fromEntries(LANGS.map((l) => [l, GAME[i + 1].from])), game: gameOf(i + 1) } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'The sitting room of a warm Indian home, open to a small court, in the last sun of the day, for the lesson about the family. All that is seen is the lesson\'s own (app/src/builders/kutumb.js and its helpers). WRITTEN BY tools/build/myfamily.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.62, _comment: 'The same room all round, for the soft light from it and for the shine in brass and eyes.' },
  sun: { position: '-6.1 4.0 2.4', color: '#ffd49c', intensity: 2.6, _comment: 'Low, from the left through the lattice windows. The light of the court from behind is the play\'s own.' },
  light: { sky: '#fbeedd', ground: '#c9976f', intensity: 1.05 },
  fog: { color: '#e8cfa4', near: 16, far: 60 },
  shadows: true,
  shadow: { extent: 2.9, mapSize: 1024, centre: '0.6 0.9 -2.2', contact: 0 },
  start: { position: '0 1.02 -0.6', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), { steps, add } = (old?.steps?.forEach((s, i) => { s.duration = LEAST[i] * 1000; /* the length is set here, not kept from the last time */ }), stepsFor)(LESSON, await loadTables(), old);
for (const [i] of STEPS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const play = { id: 'familyPlay', build: 'kutumb', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-nur-my-family'),
  notes:
    'Meena shows the class her family, in the sitting room of her home, open to a small court, in the last warm sun of the day (app/stages/kutumb.json, app/src/builders/kutumb.js). She is alone, waves, lays her hand on her heart, and shows the large empty frame on the wall (MY FAMILY). ' +
    'Then one after the other they come right up to the child, and Meena stands beside them. MOTHER brings flowers from the court, takes Meena\'s cheek in her hand and strokes her hair. FATHER lifts her high, swings her, and she sits on his arm. GRANDMOTHER has strung jasmine and puts it into her hair. GRANDFATHER lets his paper sink, looks over his glasses, winks and has a sweet for her. Her BROTHER Raju runs in with a paper plane, throws it and stumbles into her arms. Her big SISTER Rani shows how much taller she is, and they clap hands. The BABY sits on the sofa behind a cushion that falls. ' +
    'Then all are together: light goes over them, a picture is taken and hangs in the large frame; they blow kisses, and a second frame waits, empty, for the family of the child. After steps 4, 6, 7, 8 and 9 a small question is written (never spoken) with three cards; the right one answers by itself if nobody chooses. ' +
    'Steps 2, 3 and 6 are the same sentences as in eng-lkg-myself; steps 8 and 9 are also said in the lesson about the home (tools/build/myhome.js), so the order of the steps stays. Words, layout and times come from tools/build/myfamily.js and tools/build/family-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
