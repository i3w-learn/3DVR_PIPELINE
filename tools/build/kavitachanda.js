#!/usr/bin/env node
/**
 * Lay out the Hindi poem "चंदा मामा दूर के" as a small film in the courtyard of an
 * old village house on a night of full moon, and write its place.
 *
 *   node tools/build/kavitachanda.js     writes app/stages/angna.json
 *                                        and app/lessons/hin-nur-kavita-chanda.json
 *
 * The place and the play are app/src/builders/angna.js and its helpers (angna-*.js): a swept earthen yard with a white
 * rangoli, clay walls with a painted border, a carved door, a neem tree, a string cot, a small clay stove; silver light
 * from the moon and gold from two oil lamps. Little Munna and his elder sister sit on the cot; Chanda Mama, whose head
 * is the moon itself, comes down to them on a small cloud. Each half-line is acted as it is sung:
 *
 *   1 hello   the children point at the moon far away; he winks
 *   2 far     चंदा मामा दूर के       a path of light rolls from the sky to the yard, and down he comes
 *   3 cook    पुए पकाएँ बूर के        he rolls up his sleeves: puas swell in the hot ghee, sugar falls like snow
 *   4 thali   आप खाएँ थाली में       a big shining plate on his knees; he bites, and shuts his eyes
 *   5 cup     मुन्ने को दें प्याली में    a small pua in a small painted cup, for Munna
 *   6 broke   प्याली गई टूट          it slips, and breaks in five clean pieces
 *   7 upset   मुन्ना गया रूठ         his back to everybody; a funny face, a tickle; he peeps
 *   8 fresh   लाएँगे नई प्यालियाँ     two claps at the sky, and three new cups float down
 *   9 claps   बजा-बजा के तालियाँ     everybody claps on the bar
 *  10 cheer   मुन्ने को मनाएँगे       a bow, a lifted chin, a smile, a laugh, a hug
 *  11 milk    हम दूध-मलाई खाएँगे     three cups of milk and cream; white moustaches
 *  12 all     the whole poem, line by line, with a dance round the lamp
 *  13 night   he goes up again, small and smaller; good night
 *
 * THE LINES ARE SUNG, in Hindi in every language (steps 2 to 12). When each word is sung stands in
 * tools/build/chanda-times.json, which the song's own tool writes; every act, the singing mouths and how long a step
 * runs go by that file and by the clips themselves (`ffprobe`). No second of the song stands here. In English, Marathi
 * and Odia the meaning is spoken after the sung line.
 *
 * After six of the lines three picture cards rise (GAME): each right answer lights a star in the neem.
 *
 * What is said and its recordings are the lesson's own and are not changed here (checked at the end), and no step is
 * shorter than it was.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-chanda';
const STAGE = 'angna';
const LANGS = ['en', 'hi', 'mr', 'or'];

/** The poem, half a line a step: what is said, how the English voice says it, and what it means. */
const LINE = [
  ['चंदा मामा दूर के,', 'Chanda mama door ke', 'Uncle Moon, so far away,'],
  ['पुए पकाएँ बूर के।', 'Pue pakaayen boor ke', 'makes sweet puas with sugar.'],
  ['आप खाएँ थाली में,', 'Aap khaayen thaali mein', 'he eats them from a big plate,'],
  ['मुन्ने को दें प्याली में।', 'Munne ko den pyaali mein', 'and gives Munna some in a little cup.'],
  ['प्याली गई टूट,', 'Pyaali gayi toot', 'the little cup broke,'],
  ['मुन्ना गया रूठ।', 'Munna gaya rooth', 'and Munna got upset.'],
  ['लाएँगे नई प्यालियाँ,', 'Laayenge nayi pyaaliyaan', 'we will bring new cups,'],
  ['बजा-बजा के तालियाँ,', 'Baja baja ke taaliyaan', 'clapping our hands,'],
  ['मुन्ने को मनाएँगे,', 'Munne ko manaayenge', 'we will cheer Munna up,'],
  ['हम दूध-मलाई खाएँगे।', 'Hum doodh malaai khaayenge', 'and we will eat milk and cream!'],
];
const SAYS = [
  { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: चंदा मामा दूर के।', en: 'Hello kids! Let\'s say a Hindi poem: Chanda mama door ke — Uncle Moon, far away.' },
  ...LINE.map(([hi, roman, means]) => ({ hi, en: `${roman} — ${means}` })),
  {
    hi: 'अब सब मिलकर बोलो! चंदा मामा दूर के, पुए पकाएँ बूर के। आप खाएँ थाली में, मुन्ने को दें प्याली में। प्याली गई टूट, मुन्ना गया रूठ। लाएँगे नई प्यालियाँ, बजा-बजा के तालियाँ, मुन्ने को मनाएँगे, हम दूध-मलाई खाएँगे।',
    en: 'Now let\'s say it all together! Chanda mama door ke, pue pakaayen boor ke. Aap khaayen thaali mein, munne ko den pyaali mein. Pyaali gayi toot, Munna gaya rooth. Laayenge nayi pyaaliyaan, baja baja ke taaliyaan, munne ko manaayenge, hum doodh malaai khaayenge.',
  },
  { hi: 'शाबाश बच्चो! शुभ रात्रि, चंदा मामा!', en: 'Well done, kids! Good night, Uncle Moon!' },
];

const file = lessonFile(LESSON);
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [10.8, 21.7, 7.08, 7.08, 7.7, 9.9, 19.5, 14.5, 10.5, 15.0, 9.5, 51, 8.32];
const run = promisify(execFile), r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0');
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const HEARD = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)]).then(({ stdout }) => Number(stdout))))));

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s12: { …, beat, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./chanda-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s${two(n)}`]?.songEnds ?? 0;
const ALL = 12, FROM = 2;
/** Until a sung clip lies in its place (the spoken one is shorter than the song), it is taken to be the song and four and a half seconds of meaning. */
const WAITS = LEAST.map((_, i) => SUNG(i + 1) > 0 && Math.min(...HEARD[i]) < SUNG(i + 1) - 0.25);
const CLIPS = HEARD.map((list, i) => (WAITS[i] ? LANGS.map((lang) => SUNG(i + 1) + (lang !== 'hi' && i + 1 !== ALL ? 4.5 : 0)) : list));
/** How far the mouth opens on each word of each half-line, and which word (or words) of it is the great one. */
const LINES = [
  { act: 'far', loud: [0.85, 0.8, 0.95, 0.6], key: 2 },
  { act: 'cook', loud: [0.7, 0.9, 0.9, 0.6], key: 0 },
  { act: 'thali', loud: [0.9, 1, 0.95, 0.6], key: 2 },
  { act: 'cup', loud: [0.7, 0.6, 0.65, 0.95, 0.6], key: 3 },
  { act: 'broke', loud: [0.9, 0.75, 1], key: 2 },
  { act: 'upset', loud: [0.7, 0.85, 1], key: 2 },
  { act: 'fresh', loud: [0.95, 0.8, 1], key: 1 },
  { act: 'claps', loud: [1, 0.6, 1], key: 2 },
  { act: 'cheer', loud: [0.7, 0.6, 1], key: 2 },
  { act: 'milk', loud: [0.8, 0.95, 1], key: 1 },
];
/** The song of one clip; `order` says which half-lines it sings, in turn. */
function song(n, order) {
  const timed = TIMES[`s${two(n)}`], need = order.reduce((sum, l) => sum + LINES[l].loud.length, 0); if (!timed || timed.words.length !== need) throw new Error(`chanda-times.json: step ${n} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0;
  for (const l of order) {
    const { act, loud, key } = LINES[l], words = timed.words.slice(next, next + loud.length), said = LINE[l][0].split(' '); next += loud.length; if (words.map(([w]) => w).join(' ') !== said.join(' ')) throw new Error(`chanda-times.json: step ${n} does not sing "${LINE[l][0]}"`);
    words.forEach(([, from, to], k) => notes.push([from, to, loud[k]])); lines.push({ act, from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]), said, great: key, key: words[key][1] });
  }
  return { notes, lines };
}
/** The meaning is spoken so long after the song has ended. */
const MEANING_AFTER = 0.45;
const meaning = (n) => Object.fromEntries(LANGS.flatMap((lang, l) => (SUNG(n) && n !== ALL && CLIPS[n - 1][l] > SUNG(n) + MEANING_AFTER + 0.4 ? [[lang, [r2(SUNG(n) + MEANING_AFTER), r2(CLIPS[n - 1][l])]]] : [])));

/** How long the act of a step goes on after its line is over, before the cards rise (or before it ends). Seconds. */
const TELLS = [0, 0, 4.4, 6.6, 5.0, 5.2, 4.4, 14.4, 6.4, 5.4, 9.6, 6.0, 3.0, 0];
/** After these steps three picture cards rise. */
const ASKS = [2, 3, 5, 7, 8, 11];
/** From when it is the child's turn in step `n`, for each language: after its clip, and after the act. */
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(CLIPS[n - 1][l] + 0.35, (SUNG(n) || CLIPS[n - 1][l]) + TELLS[n]))]));
/** How long a step runs: the longest clip and the act; then, where there are cards, the cards, about seven seconds to choose, and the joy when it is right. */
const lengthOf = (n) => {
  const turn = Math.max(...Object.values(yours(n))), clip = Math.max(...CLIPS[n - 1]);
  const need = n === 1 ? clip + 2.4 : n === LEAST.length ? clip + 9 : ASKS.includes(n) ? turn + 1.35 + 6.8 + 4.2 : turn + 0.6;
  // Never less than a breath after the longest clip, counted as tools/build/step-timing.js counts it.
  return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10, Math.ceil((clip + 1.2) * 2) / 2 > need ? Math.ceil((clip + 1.2) * 2) / 2 : 0);
};

/* ----------------------------------------------------------------- the steps */

/** The song is a lullaby in three-time: how long a bar is, in seconds. Whatever sways or claps counts in bars. */
const BAR = r2(TIMES.s12.beat * TIMES.s12.bar);
/** When the first bar of step `n` begins: its line is sung in the whole song too, and there it is known how far before a bar the first sound comes. */
const firstOf = (n) => { if (n === ALL) return TIMES.s12.firstBeat; const before = LINES.slice(0, n - FROM).reduce((sum, { loud }) => sum + loud.length, 0), into = TIMES.s12.words[before][1] - TIMES.s12.firstBeat, first = r2(TIMES[`s${two(n)}`].words[0][1] - (into - Math.round(into / BAR) * BAR)); if (Math.abs(into - Math.round(into / BAR) * BAR) > TIMES.s12.beat / 2) throw new Error(`step ${n}: its first word is not near a bar`); return first; };
const line = (n, order) => ({ ...song(n, order), bar: BAR, first: firstOf(n) });
const each = (...times) => Object.fromEntries(LANGS.map((lang, i) => [lang, times[i]]));
const twelve = TIMES.s12, beat12 = (n) => r2(twelve.firstBeat + n * twelve.beat), keyOf = (n) => { const { words } = TIMES[`s${two(n)}`]; return words[LINES[n - FROM].key][1]; };
/** The great word over a step, in Hindi, the small one under it in English, and the moment it comes. */
const named = (big, small, wordAt) => ({ big, small, wordAt });
/** When "Chanda Mama" is spoken in step 1, and "good night" in step 13, read off the four recordings. */
const NAME = each(3.08, 3.56, 4.52, 5.48), NIGHT = each(1.76, 1.72, 1.6, 1.84);
const STEPS = [
  { act: 'hello', bar: BAR, first: 0, at: { name: NAME }, ...named('चंदा मामा', 'UNCLE MOON', NAME) },
  { act: 'far', ...line(2, [0]), ...named('दूर', 'FAR AWAY', keyOf(2)) },
  { act: 'cook', ...line(3, [1]), ...named('पुए', 'SWEET PUAS', keyOf(3)) },
  { act: 'thali', ...line(4, [2]), ...named('थाली', 'BIG PLATE', keyOf(4)) },
  { act: 'cup', ...line(5, [3]), ...named('प्याली', 'LITTLE CUP', keyOf(5)) },
  { act: 'broke', ...line(6, [4]), ...named('टूट', 'BROKE', keyOf(6)) },
  { act: 'upset', ...line(7, [5]), ...named('रूठ', 'UPSET', keyOf(7)) },
  { act: 'fresh', ...line(8, [6]), ...named('नई', 'NEW', keyOf(8)) },
  { act: 'claps', ...line(9, [7]), ...named('तालियाँ', 'CLAPS', keyOf(9)) },
  { act: 'cheer', ...line(10, [8]), ...named('मनाएँगे', 'CHEER UP', keyOf(10)) },
  { act: 'milk', ...line(11, [9]), ...named('दूध', 'MILK', keyOf(11)) },
  { act: 'all', ...line(12, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), at: { music: twelve.music.map((m) => m.map(beat12)), chord: twelve.lastChord, ends: twelve.songEnds } },
  { act: 'night', bar: BAR, first: 0, at: { bye: NIGHT }, ...named('शुभ रात्रि', 'GOOD NIGHT', NIGHT) },
];
// What is written over a step must be said in it, letter for letter.
STEPS.forEach((s, i) => { if (s.big && !SAYS[i].hi.includes(s.big)) throw new Error(`step ${i + 1}: "${s.big}" is not in what is said`); });

/* ------------------------------------------------------------------ the game */

/**
 * Every written sentence of the game "Light the stars" (app/src/builders/angna-khel.js): en, hi, mr, or.
 * They are written, never spoken. `cards`: the three cards by their number in `names`; `right`: which of the three it is.
 */
const GAME = {
  asks: {
    2: { ask: ['Who comes from far away?', 'दूर से कौन आया?', 'लांबून कोण आलं?', 'ଦୂରରୁ କିଏ ଆସିଲା?'], yes: ['Yes! Uncle Moon!', 'हाँ! चंदा मामा!', 'हो! चांदोबा मामा!', 'ହଁ! ଜହ୍ନ ମାମୁ!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['What does he cook?', 'मामा क्या पकाते हैं?', 'मामा काय बनवतात?', 'ମାମୁ କ\'ଣ ତିଆରି କରନ୍ତି?'], yes: ['Yes! Sweet puas!', 'हाँ! मीठे पुए!', 'हो! गोड पुए!', 'ହଁ! ମିଠା ପିଠା!'], cards: [3, 4, 5], right: 0 },
    5: { ask: ['What does Munna get?', 'मुन्ने को क्या मिला?', 'मुन्नाला काय मिळालं?', 'ମୁନାକୁ କ\'ଣ ମିଳିଲା?'], yes: ['Yes! A little cup!', 'हाँ! छोटी प्याली!', 'हो! छोटी वाटी!', 'ହଁ! ଛୋଟ କପ!'], cards: [8, 7, 6], right: 2 },
    7: { ask: ['How does Munna feel?', 'मुन्ने को क्या हुआ?', 'मुन्नाला काय झालं?', 'ମୁନାର କ\'ଣ ହେଲା?'], yes: ['Yes! He is upset.', 'हाँ! वह रूठ गया।', 'हो! तो रुसला.', 'ହଁ! ସେ ରୁଷିଛି।'], cards: [10, 9, 11], right: 1 },
    8: { ask: ['How many new cups?', 'नई प्यालियाँ कितनी हैं?', 'नव्या वाट्या किती आहेत?', 'ନୂଆ କପ କେତୋଟି?'], yes: ['One, two, three!', 'एक, दो, तीन!', 'एक, दोन, तीन!', 'ଏକ, ଦୁଇ, ତିନି!'], cards: [12, 13, 14], right: 0 },
    11: { ask: ['What do they drink?', 'सब क्या पी रहे हैं?', 'सगळे काय पीत आहेत?', 'ସମସ୍ତେ କ\'ଣ ପିଉଛନ୍ତି?'], yes: ['Yes! Milk and cream!', 'हाँ! दूध-मलाई!', 'हो! दूध-साय!', 'ହଁ! ଦୁଧ ସର!'], cards: [16, 17, 15], right: 2 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Moon', 'चाँद', 'चंद्र', 'ଜହ୍ନ'], ['Bus', 'बस', 'बस', 'ବସ୍'], ['Cow', 'गाय', 'गाय', 'ଗାଈ'],
    ['Puas', 'पुए', 'पुए', 'ପିଠା'], ['Fish', 'मछली', 'मासा', 'ମାଛ'], ['Stones', 'पत्थर', 'दगड', 'ପଥର'],
    ['Cup', 'प्याली', 'वाटी', 'କପ'], ['Bucket', 'बाल्टी', 'बादली', 'ବାଲ୍ଟି'], ['Shoe', 'जूता', 'बूट', 'ଜୋତା'],
    ['Upset', 'रूठा', 'रुसला', 'ରୁଷିଛି'], ['Happy', 'खुश', 'खुश', 'ଖୁସି'], ['Sleepy', 'नींद में', 'झोपेत', 'ନିଦରେ'],
    ['3', '3', '3', '3'], ['1', '1', '1', '1'], ['5', '5', '5', '5'],
    ['Milk', 'दूध', 'दूध', 'ଦୁଧ'], ['Tea', 'चाय', 'चहा', 'ଚା'], ['Rain', 'बारिश', 'पाऊस', 'ବର୍ଷା'],
  ],
  /** Step 12: whoever is touched hops. Step 13: a touched star flares up. */
  dance: ['Dance with us! Touch a friend.', 'हमारे साथ नाचो! किसी को छुओ।', 'आमच्यासोबत नाच! कुणाला तरी हात लाव.', 'ଆମ ସହ ନାଚ! ଜଣକୁ ଛୁଅଁ।'],
  bye: ['Touch a star. Good night!', 'तारे को छुओ। शुभ रात्रि!', 'ताऱ्याला हात लाव. शुभ रात्री!', 'ତାରାକୁ ଛୁଅଁ। ଶୁଭ ରାତ୍ରି!'],
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n];
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return n === 12 || n === 13 ? said((l) => ({ ask: (n === 12 ? GAME.dance : GAME.bye)[l] })) : undefined;
}
if (Object.keys(GAME.asks).join() !== ASKS.join()) throw new Error('the questions of GAME are not those of ASKS');

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The inner courtyard of an old village house on a night of full moon, for the poem "चंदा मामा दूर के". Walls, yard, tree, sky and everybody in it are all the play\'s own (app/src/builders/angna.js and its helpers). ' +
    'WRITTEN BY tools/build/kavitachanda.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Only for a little shine in eyes, brass and silk: the sky that is seen is the play\'s.' },
  sun: { position: '2.6 4.9 -7.2', color: '#b9ccff', intensity: 1.75, _comment: 'The moon: from behind the yard and above, so that hair and shoulders have a silver edge and the shadows come towards the child. The faces have the gold of the lamps, which the play brings itself.' },
  light: { sky: '#6f8ede', ground: '#6b5468', intensity: 0.74 },
  shadows: true,
  shadow: { extent: 3.6, mapSize: 2048, centre: '0 0.7 -2.4', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const tables = await loadTables();
const old = await fs.readFile(file, 'utf8').then(JSON.parse);
const { steps, add: step } = stepsFor(LESSON, tables, null);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), asks: ASKS.includes(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(CLIPS[i][l])])), sung: SUNG(i + 1), means: meaning(i + 1), ...s, game: game(i + 1), nth: ASKS.indexOf(i + 1) })) };
const play = { id: 'chandaPlay', build: 'angna', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "चंदा मामा दूर के", half a line a step, as one small film in the courtyard of an old village house on a night of full moon (app/stages/angna.json, app/src/builders/angna.js). Chanda Mama is a kind uncle whose head is the moon itself, with a living face, a silver moustache and a kurta of white silk; he rides on a small cloud. Little Munna and his elder sister sit on a string cot. ' +
    'They point at the moon and he winks; a path of light rolls down and he comes; he cooks puas in hot ghee and sugar falls like snow; he eats from a big brass plate; Munna is given a small one in a painted cup; it breaks, and nobody scolds; Munna is upset and is cheered up; new cups come from the sky; everybody claps; milk and cream; the whole poem with a dance; good night. ' +
    'The lines are sung in Hindi in every language; the meaning is spoken after them in English, Marathi and Odia. When each word is sung stands in tools/build/chanda-times.json, and every act and the singing mouths go by that file. ' +
    'Words, layout and times come from tools/build/kavitachanda.js: change them there.',
  objects: [play],
  steps,
};

for (const [i, s] of steps.entries()) {
  const before = old.steps[i];
  if (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio || s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would change what is said, or be shorter`);
}
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
const waits = WAITS.flatMap((w, i) => (w ? [i + 1] : []));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json${waits.length ? `; the sung clips of steps ${waits.join(', ')} are not here yet: song + 4.5 s is taken` : ''}`);
