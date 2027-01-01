#!/usr/bin/env node
/**
 * Lay the "My toys" lesson out: a morning in a child's room, a small boy, his puppy, and ten toys that do what real ones do.
 *
 *   node tools/build/mytoys.js     writes app/stages/pitara.json and app/lessons/evs-nur-my-toys.json
 *
 * The child who looks is as small as a toy: it sits on the floor of the room, before the toy chest (पिटारा), with the boy at the right and the puppy at the
 * left; behind them a door stands open to a terrace over the roofs of the town. One place and one small story, without a cut:
 *   hello    the boy lifts the lid of the chest, light comes out, the toys look over its edge;
 *   ball     he lets it fall at the very words: it is pressed flat, loses height with each bounce, and rolls out; the puppy after it;
 *   top      he winds the cord round it and throws it: it stands and hums, grows slow, leans, wobbles and falls over;
 *   train    it puffs at each "choo" and goes round the chest on its tin rails, leaning in the bends;
 *   car      wound up with its key it races the puppy across the boards, and skids;
 *   blocks   one on another at each word; when the voice has ended, the puppy's tail knocks the tower over;
 *   teddy    his fur gives under the hands that hug him;          doll   her cap is put on her head and set straight;
 *   drum     a beat at each word, dust hops on the skin;          balloon  it slips from his hand and goes up, a step at each "up";
 *   kite     on the terrace, high in the wind, the line in his hand;   all   the ten in half a ring round him, each hops as it is named.
 * How each toy moves is worked out like the real thing (app/src/builders/pitara-chaal.js), so it is right however long a voice takes.
 *
 * After five of the steps one small thing is asked (GAME, below: written, never spoken); each right answer sticks a shining star on the chest. Nobody has to
 * play: the right card lights by itself.
 *
 * What is said and its recordings are the lesson's own and are not changed here, and no step is shorter than it was: both are checked below. When a word is
 * said, in each language, stands in tools/build/toys-times.json; every act goes by that.
 *
 * The room and all that is in it: app/src/builders/pitara.js and its helpers. Their shapes and pictures come from tools/build/pitara-*.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'evs-nur-my-toys', STAGE = 'pitara', LANGS = ['en', 'hi', 'mr', 'or'];
/** No step is ever shorter than this (seconds). */
const LEAST = [7.5, 8.5, 8.5, 10, 8.5, 8.5, 8.5, 8.5, 8.5, 8.5, 8.5, 13];
/** Longer where the play needs it after the voice has ended: the puppy's leap, the tower that falls, the doll that dances, the way to the rug, the line that is wound in. */
const ROOM = [7.5, 8.5, 8.5, 11.4, 8.5, 11.4, 8.5, 10.2, 21, 9.6, 20, 13.6];
const TIMES = JSON.parse(await fs.readFile(new URL('./toys-times.json', import.meta.url), 'utf8'));

/** The steps: what is done (`act`), the word that stands there, what is said (English and Hindi; the other languages keep what they have). */
const STEPS = [
  { act: 'hello', word: 'MY\nTOYS', hindi: 'मेरे खिलौने', say: { en: 'Hello kids! These are my toys. Let us play!', hi: 'नमस्ते बच्चो! ये हैं मेरे खिलौने। चलो खेलें!' } },
  { act: 'ball', word: 'BALL', hindi: 'गेंद', say: { en: 'This is a ball. The ball goes bounce, bounce, bounce!', hi: 'यह गेंद है। गेंद टप, टप, टप उछलती है!' } },
  { act: 'top', word: 'TOP', hindi: 'लट्टू', say: { en: 'This is a top. The top spins round and round.', hi: 'यह लट्टू है। लट्टू गोल-गोल घूमता है।' } },
  { act: 'train', word: 'TRAIN', hindi: 'रेलगाड़ी', say: { en: 'This is a toy train. Choo choo! It goes round and round.', hi: 'यह खिलौना रेलगाड़ी है। छुक छुक! यह गोल-गोल चलती है।' } },
  { act: 'car', word: 'CAR', hindi: 'कार', say: { en: 'This is a toy car. The car runs fast.', hi: 'यह खिलौना कार है। कार तेज़ दौड़ती है।' } },
  { act: 'blocks', word: 'BLOCKS', hindi: 'ब्लॉक', say: { en: 'These are blocks. We put one block on top of another.', hi: 'ये ब्लॉक हैं। हम एक ब्लॉक के ऊपर दूसरा ब्लॉक रखते हैं।' } },
  { act: 'teddy', word: 'TEDDY', hindi: 'टेडी भालू', say: { en: 'This is a teddy bear. It is soft and cuddly.', hi: 'यह टेडी भालू है। यह नरम और प्यारा है।' } },
  { act: 'doll', word: 'DOLL', hindi: 'गुड़िया', say: { en: 'This is a doll. The doll wears a pretty cap.', hi: 'यह गुड़िया है। गुड़िया ने प्यारी टोपी पहनी है।' } },
  { act: 'drum', word: 'DRUM', hindi: 'ड्रम', say: { en: 'This is a drum. Dum, dum, dum! We beat the drum.', hi: 'यह ड्रम है। ढम, ढम, ढम! हम ड्रम बजाते हैं।' } },
  { act: 'balloon', word: 'BALLOON', hindi: 'गुब्बारा', say: { en: 'This is a balloon. The balloon goes up, up, up!', hi: 'यह गुब्बारा है। गुब्बारा ऊपर, ऊपर, ऊपर जाता है!' } },
  { act: 'kite', word: 'KITE', hindi: 'पतंग', say: { en: 'This is a kite. The kite flies high in the sky.', hi: 'यह पतंग है। पतंग आसमान में ऊँची उड़ती है।' } },
  { act: 'all', word: 'MY\nTOYS', hindi: 'मेरे खिलौने', say: { en: 'Ball, top, train, car, blocks, teddy, doll, drum, balloon and kite. I love my toys!', hi: 'गेंद, लट्टू, रेलगाड़ी, कार, ब्लॉक, टेडी, गुड़िया, ड्रम, गुब्बारा और पतंग। मुझे अपने खिलौने बहुत पसंद हैं!' } },
];

const TOYS = ['ball', 'top', 'train', 'car', 'blocks', 'teddy', 'doll', 'drum', 'balloon', 'kite'];
/** The game. `cards`: which three of TOYS are shown, from the left; `right`: which of them it is. Every sentence is written on the screen, never spoken. */
const GAME = {
  names: { en: ['Ball', 'Top', 'Train', 'Car', 'Blocks', 'Teddy', 'Doll', 'Drum', 'Balloon', 'Kite'], hi: ['गेंद', 'लट्टू', 'रेलगाड़ी', 'कार', 'ब्लॉक', 'टेडी', 'गुड़िया', 'ड्रम', 'गुब्बारा', 'पतंग'], mr: ['चेंडू', 'भोवरा', 'आगगाडी', 'गाडी', 'ठोकळे', 'टेडी', 'बाहुली', 'ड्रम', 'फुगा', 'पतंग'], or: ['ବଲ୍', 'ଲାଟୁ', 'ରେଳଗାଡ଼ି', 'କାର୍', 'ବ୍ଲକ୍', 'ଟେଡି', 'ପୁତୁଳି', 'ଡ୍ରମ୍', 'ବେଲୁନ୍', 'ଗୁଡ଼ି'] },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' }, yes: { en: 'Yes!', hi: 'हाँ!', mr: 'हो!', or: 'ହଁ!' },
  top: { cards: ['top', 'teddy', 'blocks'], right: 0, ask: { en: 'Which one spins?', hi: 'कौन घूमता है?', mr: 'कोण गरगर फिरतं?', or: 'କିଏ ଘୂରେ?' } },
  car: { cards: ['doll', 'car', 'drum'], right: 1, ask: { en: 'Which one runs fast?', hi: 'कौन तेज़ दौड़ता है?', mr: 'कोण वेगात धावतं?', or: 'କିଏ ଜୋରରେ ଦୌଡ଼େ?' } },
  teddy: { cards: ['blocks', 'train', 'teddy'], right: 2, ask: { en: 'Which one is soft?', hi: 'कौन नरम है?', mr: 'कोण मऊ आहे?', or: 'କିଏ ନରମ?' } },
  drum: { cards: ['drum', 'ball', 'kite'], right: 0, ask: { en: 'Which one goes dum dum?', hi: 'कौन ढम-ढम बजता है?', mr: 'कोण ढम-ढम वाजतं?', or: 'କିଏ ଢମ ଢମ ବାଜେ?' } },
  kite: { cards: ['car', 'kite', 'top'], right: 1, ask: { en: 'Which one flies?', hi: 'कौन उड़ता है?', mr: 'कोण उडतं?', or: 'କିଏ ଉଡ଼େ?' } },
};
/** How long the recordings are (the longest and each language's own end), so that a question comes when the voice has ended and the play has had its time. */
const CLIP = [5.6, 5.2, 4.5, 6.1, 4.1, 6.5, 4.2, 6.5, 6.3, 5.3, 4.6, 11.5], PAUSE = { top: 3.6, car: 3.4, teddy: 2.4, drum: 2.2, kite: 2.6 }, PLAY = 1.35 + 5.4 + 4.5;
const gameOf = (act) => { const g = GAME[act]; return g ? { cards: g.cards.map((n) => TOYS.indexOf(n)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: `${GAME.yes[l]} ${GAME.names[l][TOYS.indexOf(g.cards[g.right])]}!`, wrong: GAME.wrong[l], names: GAME.names[l] }])) } : undefined; };
const yours = (i) => Math.round((CLIP[i] + PAUSE[STEPS[i].act]) * 100) / 100, lengthOf = (i) => (GAME[STEPS[i].act] ? Math.max(ROOM[i], Math.ceil((yours(i) + PLAY) * 10) / 10) : ROOM[i]);

const stage = {
  id: STAGE,
  _comment: "A child's room in the morning with its door open to a roof terrace, for the lesson about toys (पिटारा, the toy chest). All that is seen is the lesson's own (app/src/builders/pitara.js and its helpers). WRITTEN BY tools/build/mytoys.js: change the place there, not here.",
  sky: { hdri: 'cloudy.jpg', intensity: 0.30, _comment: 'Only for things of other builders; what the toys mirror is a small picture of this very room, made by the play.' },
  sun: { position: '7.3 5.66 -3.83', color: '#ffdca6', intensity: 5.0, _comment: 'From the right, a little from behind: through the window and the door only (pitara-stuff.js, `sunny`).' },
  light: { sky: '#fff0da', ground: '#b87c48', intensity: 0.22 },
  fog: { color: '#f3dfc0', near: 60, far: 200 },
  shadows: true,
  shadow: { extent: 3.1, mapSize: 2048, centre: '0.1 1.0 -3.2', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const [i] of STEPS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const plan = { steps: STEPS.map(({ act, word, hindi }, i) => ({ act, word, hindi, length: lengthOf(i), at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...(GAME[act] ? { yours: yours(i), game: gameOf(act) } : {}) })) }, play = { id: 'toysPlay', build: 'pitara', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(lengthOf(i) * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-nur-my-toys'),
  notes:
    'My toys, as one small story in a child\'s room in the morning (app/stages/pitara.json, app/src/builders/pitara.js). The child is as small as a toy and sits on the floor before the toy chest; a boy of about four sits at the right, his puppy at the left, and a door stands open to a roof terrace. The boy lifts the lid, light comes out and the toys look over the edge. ' +
    'BALL bounces at the very words, lower each time, and rolls out. TOP is wound with its cord and thrown, hums, leans and falls. TRAIN goes round the chest on tin rails and puffs at each "choo". CAR races the puppy. BLOCKS are put one on another, and afterwards the puppy\'s tail knocks them over. TEDDY is hugged, his fur gives. The DOLL gets her cap. DRUM is beaten at each "dum". BALLOON goes up a step at each "up". KITE flies over the terrace. On the last step all ten stand round the boy and each hops as it is named. ' +
    'How each toy moves is worked out like the real thing. Each toy obeys a touch, twice in its own way. After five steps three cards ask for one of the toys (written, never spoken); each right answer sticks a star on the chest, and the right card lights by itself. ' +
    'Covers the sheet\'s Nursery EVS "My toys". Words, layout and times come from tools/build/mytoys.js and tools/build/toys-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
