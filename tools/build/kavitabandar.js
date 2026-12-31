#!/usr/bin/env node
/**
 * Lay out the Hindi poem "बंदर मामा पहन पजामा" as a small film at a feast in a mango orchard, and write its place.
 *
 *   node tools/build/kavitabandar.js     writes app/stages/amrai.json
 *                                        and app/lessons/hin-nur-kavita-bandar.json
 *
 * The place and the play are app/src/builders/amrai.js and its helpers: a clearing under two old mango trees when the
 * day goes down, brass lamps in the boughs, a low table laid for a feast. Bandar Mama is a real young monkey, vain and
 * lovable; a girl and a small boy are the guests. Each line is acted as it is sung:
 *
 *   1 hello     the children wait; he hangs head down from the bough, waves, and points to his striped pajama beside him
 *   2 पजामा     shaken like a flag, both feet in with one jump, the string pulled tight
 *   3 दावत      his tail whisks the cloth off the feast; he strides to it, his nose goes before him; he bows
 *   4 कुर्ता, टोपी, जूता   the head that does not find the hole, the cap over the eyes, one stamp for each shoe
 *   5 इतराए     a brass plate is his mirror
 *   6 रसगुल्ला   7 उई-उई: it is hot
 *   8           the whole poem twice, sung and paraded; the second time he blows first
 *   9 टाटा      he shares, and goes up into his tree
 *
 * (Older plays of this lesson, bandarnatak.js on the page dawatmanch.json and the ground dawatshamiana.json, are still
 * there; this lesson no longer uses them.)
 *
 * THE LINES ARE SUNG (steps 2 to 8), in Hindi in every language. When each word is sung stands in
 * tools/build/bandar-times.json, which the song's own tool writes; every act, the singing mouths and how long a step
 * runs go by that file and by the clips themselves (`ffprobe`). In English, Marathi and Odia the meaning is spoken
 * after the sung line.
 *
 * THE GAME ("Dress Bandar Mama"): after most steps three picture cards rise; each right one lights one more lamp in
 * the mango tree. It waits about seven seconds and then answers by itself. Its texts are GAME below: written, never
 * spoken.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from raw/translations/ (keyed by the
 * English). A clip is named after its step.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-bandar';
const STAGE = 'amrai';

/** The poem: as it is printed, and as the English voice is to say it. */
const LINE = {
  one: { hi: 'बंदर मामा पहन पजामा,', roman: 'Bandar mama pahan pajama,', means: 'Uncle Monkey put on his pyjamas' },
  two: { hi: 'दावत खाने आए।', roman: 'Daawat khaane aaye.', means: 'and came to the feast.' },
  three: { hi: 'ढीला कुर्ता, टोपी, जूता,', roman: 'Dheela kurta, topi, joota,', means: 'a loose kurta, a cap and shoes,' },
  four: { hi: 'पहन बहुत इतराए।', roman: 'Pahan bahut itraaye.', means: 'he wore them and showed off.' },
  five: { hi: 'रसगुल्ले की कही जो उसने, मुँह में अपने डाला,', roman: 'Rasgulle ki kahi jo usne, munh mein apne daala,', means: 'he asked for a rasgulla and popped it in his mouth,' },
  six: { hi: 'उई-उई कर उछल पड़े, मुँह में पड़ गया छाला!', roman: 'Ui ui kar uchhal pade, munh mein pad gaya chhaala!', means: 'it was so hot, he jumped up going ooh, ooh!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.!]$/, '')} — ${l.means}` });

const LINES = [LINE.one, LINE.two, LINE.three, LINE.four, LINE.five, LINE.six];

const SAYS = [
  { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: बंदर मामा पहन पजामा।', en: 'Hello kids! Let\'s say a Hindi poem: Bandar mama pahan pajama — Uncle Monkey in his pyjamas!' },
  ...LINES.map(lineSay),
  {
    hi: 'अब सब मिलकर बोलो! बंदर मामा पहन पजामा, दावत खाने आए। ढीला कुर्ता, टोपी, जूता, पहन बहुत इतराए। रसगुल्ले की कही जो उसने, मुँह में अपने डाला, उई-उई कर उछल पड़े, मुँह में पड़ गया छाला!',
    en: 'Now let\'s say it all together! Bandar mama pahan pajama, daawat khaane aaye. Dheela kurta, topi, joota, pahan bahut itraaye. Rasgulle ki kahi jo usne, munh mein apne daala, ui ui kar uchhal pade, munh mein pad gaya chhaala!',
  },
  { hi: 'शाबाश बच्चो! टाटा, बंदर मामा!', en: 'Well done, kids! Bye-bye, Uncle Monkey!' },
];

const file = lessonFile(LESSON);
const LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [11.3, 7.58, 6.96, 8.0, 6.96, 10.68, 13.0, 28.42, 17.0];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const HEARD = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s08: { …, beat, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./bandar-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;
/** Which act plays each line, which word of it the scene is about, and how far a mouth opens on each word. */
const ACTS = ['pajama', 'dawat', 'kurta', 'show', 'rasgulla', 'hot'], KEY = [3, 0, 1, 2, 0, 0];
const LOUD = [[0.8, 0.95, 0.7, 1], [1, 0.9, 0.85], [0.7, 0.8, 0.9, 1], [0.7, 0.85, 1], [0.95, 0.5, 0.7, 0.75, 0.8, 0.7, 0.6, 0.75, 1], [1, 0.6, 0.8, 0.9, 0.7, 0.6, 0.7, 0.7, 1]];

/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LOUD[n].length, 0);
  if (!timed || timed.words.length !== need) throw new Error(`bandar-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0;
  for (const n of order) {
    const words = timed.words.slice(next, next + LOUD[n].length); next += LOUD[n].length;
    words.forEach(([, from, to], k) => notes.push([from, to, LOUD[n][k]]));
    lines.push({ act: ACTS[n], from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]), said: LINES[n].hi, key: words[KEY[n]][1] });
  }
  return { notes, lines };
}
/** After the song has ended the meaning is spoken in English, Marathi and Odia. */
const MEANING_AFTER = 0.3;
const meaning = (n) => Object.fromEntries(LANGS.flatMap((lang, l) => (SUNG(n) && n !== 8 && HEARD[n - 1][l] > SUNG(n) + MEANING_AFTER + 0.4 ? [[lang, [r2(SUNG(n) + MEANING_AFTER), r2(HEARD[n - 1][l])]]] : [])));
/** From when it is the child's turn in step `n`, for each language: after its clip, and after what he does when the line is over. */
const AFTER = [0, 0, 2.6, 2.6, 3.2, 2.2, 2.4, 4.4];
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(HEARD[n - 1][l] + 0.35, SUNG(n) + (AFTER[n] ?? 0)))]));
/** How long a step runs: the longest clip and what they do after it. With cards: seven seconds to choose, and what follows. */
const lengthOf = (n) => {
  const turn = Math.max(...Object.values(yours(n))), clip = Math.max(...HEARD[n - 1]);
  const need = n === 1 ? clip + 3.4 : n === 8 ? clip + 2.6 : n === 9 ? clip + 7 : n === 5 ? turn + 8.2 : turn + 1.35 + 6.8 + 3.6;
  return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10);
};

/* ----------------------------------------------------------------- the steps */

const line = (n, order) => ({ ...song(`s0${n}`, order), beat: TIMES.s08.beat });
/** The word over them: Hindi and large, English small under it, and the moment it comes. */
const named = (word, small, wordAt) => ({ word, small, wordAt });
const each = (en, hi, mr, or) => ({ en, hi, mr, or });
const eight = TIMES.s08, beat8 = (n) => r2(eight.firstBeat + n * eight.beat), sung = (n, k) => TIMES[`s0${n}`].words[k][1];

/** In the great song every line stands in the air, in one piece or in two, each in two short rows: from which word to which, the rows, and what in it is gold. */
const WRITTEN = [
  [[0, 3, ['बंदर मामा', 'पहन पजामा,'], ['पजामा', 3]]], [[0, 2, ['दावत', 'खाने आए।'], ['दावत', 0]]], [[0, 3, ['ढीला कुर्ता,', 'टोपी, जूता,'], ['कुर्ता', 1], ['टोपी', 2], ['जूता', 3]]], [[0, 2, ['पहन बहुत', 'इतराए।'], ['इतराए', 2]]],
  [[0, 4, ['रसगुल्ले की', 'कही जो उसने,'], ['रसगुल्ले', 0]], [5, 8, ['मुँह में', 'अपने डाला,'], ['डाला', 8]]], [[0, 3, ['उई-उई कर', 'उछल पड़े,'], ['उई-उई', 0]], [4, 8, ['मुँह में', 'पड़ गया छाला!'], ['छाला', 8]]],
];
const written = () => { const list = eightLines.flatMap(({ words }, n) => WRITTEN[n % 6].map(([a, b, rows, ...keys]) => ({ rows, keys: keys.map(([key, k]) => [key, words[k][0]]), from: r2(words[a][0] - 0.22), to: r2(words[b][1] + 0.15) }))); return list.map((l, i) => ({ ...l, to: Math.min(l.to, list[i + 1] ? r2(list[i + 1].from - 0.14) : Infinity) })); };
const eightLines = song('s08', [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]).lines;

const STEPS = [
  // When the voice says his name was read off the loudness of each clip.
  { act: 'hello', at: { name: each(3.3, 3.73, 4.25, 5.03) }, ...named('बंदर मामा', 'Uncle Monkey', each(3.3, 3.73, 4.25, 5.03)) },
  { act: 'pajama', ...line(2, [0]), ...named('पजामा', 'Pyjamas', sung(2, 3)) },
  { act: 'dawat', ...line(3, [1]), ...named('दावत', 'Feast', sung(3, 0)) },
  // Three words, one after the other, in the same place.
  { act: 'kurta', ...line(4, [2]), words3: [['कुर्ता', 'Kurta', sung(4, 1)], ['टोपी', 'Cap', sung(4, 2)], ['जूता', 'Shoes', sung(4, 3)]] },
  { act: 'show', ...line(5, [3]), ...named('इतराना', 'Showing off', sung(5, 2)) },
  { act: 'rasgulla', ...line(6, [4]), ...named('रसगुल्ला', 'Rasgulla', sung(6, 0)) },
  { act: 'hot', ...line(7, [5]), ...named('गरम!', 'Hot!', sung(7, 0)) },
  { act: 'all', ...line(8, [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]), written: written(), at: { first: eight.firstBeat, music: eight.music.map((m) => m.map(beat8)), chord: eight.lastChord, ends: eight.songEnds } },
  { act: 'bye', at: { bye: each(3.5, 1.45, 2.33, 1.5) }, ...named('टाटा', 'Bye-bye', each(3.5, 1.45, 2.33, 1.5)) },
];

/* ------------------------------------------------------------------ the game */

/**
 * Everything the game writes, in the order of LANGS; it is written, never spoken. `cards` are the numbers of the
 * pictures on the sheet of cards, `names` what stands under each, `right` the place of the right one in the row.
 */
const GAME = {
  asks: {
    2: { ask: ['What does Mama put on?', 'मामा ने क्या पहना?', 'मामाने काय घातलं?', 'ମାମା କ\'ଣ ପିନ୍ଧିଲେ?'], yes: ['Yes! Pyjamas!', 'हाँ! पजामा!', 'हो! पायजमा!', 'ହଁ! ପାଇଜାମା!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['Where does Mama go?', 'मामा कहाँ आए?', 'मामा कुठे आला?', 'ମାମା କେଉଁଠିକି ଆସିଲେ?'], yes: ['Yes! To the feast!', 'हाँ! दावत में!', 'हो! मेजवानीला!', 'ହଁ! ଭୋଜିକୁ!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['What goes on his head?', 'सिर पर क्या पहनते हैं?', 'डोक्यावर काय घालतात?', 'ମୁଣ୍ଡରେ କ\'ଣ ପିନ୍ଧନ୍ତି?'], yes: ['Yes! The cap!', 'हाँ! टोपी!', 'हो! टोपी!', 'ହଁ! ଟୋପି!'], cards: [7, 8, 6], right: 2 },
    6: { ask: ['What does Mama eat?', 'मामा ने क्या खाया?', 'मामाने काय खाल्लं?', 'ମାମା କ\'ଣ ଖାଇଲେ?'], yes: ['Yes! A rasgulla!', 'हाँ! रसगुल्ला!', 'हो! रसगुल्ला!', 'ହଁ! ରସଗୋଲା!'], cards: [10, 9, 11], right: 1 },
    7: { ask: ['Hot food: what do we do first?', 'गरम खाना: पहले क्या करें?', 'गरम जेवण: आधी काय करायचं?', 'ଗରମ ଖାଇବା: ଆଗ କ\'ଣ କରିବା?'], yes: ['Yes! Blow on it!', 'हाँ! फूँक मारो!', 'हो! फुंकर मारा!', 'ହଁ! ଫୁଙ୍କିବା!'], cards: [12, 13, 14], right: 0 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Pyjamas', 'पजामा', 'पायजमा', 'ପାଇଜାମା'], ['Umbrella', 'छाता', 'छत्री', 'ଛତା'], ['Sari', 'साड़ी', 'साडी', 'ଶାଢ଼ି'],
    ['Feast', 'दावत', 'मेजवानी', 'ଭୋଜି'], ['School', 'स्कूल', 'शाळा', 'ସ୍କୁଲ'], ['Bed', 'बिस्तर', 'अंथरूण', 'ବିଛଣା'],
    ['Cap', 'टोपी', 'टोपी', 'ଟୋପି'], ['Shoe', 'जूता', 'बूट', 'ଜୋତା'], ['Kurta', 'कुर्ता', 'कुर्ता', 'କୁର୍ତ୍ତା'],
    ['Rasgulla', 'रसगुल्ला', 'रसगुल्ला', 'ରସଗୋଲା'], ['Banana', 'केला', 'केळं', 'କଦଳୀ'], ['Roti', 'रोटी', 'पोळी', 'ରୁଟି'],
    ['Blow', 'फूँको', 'फुंकर', 'ଫୁଙ୍କ'], ['Swallow', 'निगलो', 'गिळा', 'ଗିଳ'], ['Throw', 'फेंको', 'फेका', 'ଫୋପାଡ଼'],
  ],
  /** Step 5: every touch is one more pose. Step 8: a lamp swings, a guest hops. Step 9: the tail waves back. */
  pose: ['Touch Mama. One more pose!', 'मामा को छुओ। एक और अदा!', 'मामाला हात लाव. अजून एक ऐट!', 'ମାମାଙ୍କୁ ଛୁଅଁ। ଆଉ ଗୋଟିଏ ଢଙ୍ଗ!'],
  dance: ['Dance with us! Touch a friend.', 'हमारे साथ नाचो! किसी दोस्त को छुओ।', 'आमच्यासोबत नाच! मित्राला हात लाव.', 'ଆମ ସହ ନାଚ! ଜଣେ ସାଙ୍ଗକୁ ଛୁଅଁ।'],
  bye: ['Wave to Mama!', 'मामा को टाटा करो!', 'मामाला टाटा कर!', 'ମାମାଙ୍କୁ ଟାଟା କର!'],
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => ({ ask: (n === 5 ? GAME.pose : n === 8 ? GAME.dance : GAME.bye)[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'A clearing under two old mango trees when the day goes down, laid for a feast, for the poem "बंदर मामा पहन पजामा". Trees, lamps, table and everybody in it are the play\'s own (app/src/builders/amrai.js and its helpers); ' +
    'what is far is a picture that tools/build/amrai-baag.js makes out of numbers. WRITTEN BY tools/build/kavitabandar.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 1, _comment: 'Only until the orchard\'s own light is here: amrai-jagah.js lights everything with its picture.' },
  sun: { position: '-2.5 3.9 4.2', color: '#ffd6a0', intensity: 2.0, _comment: 'The light of the brass lamps over the clearing, from the left and a little from the child\'s side, so that every face is in it. The sun itself is behind them and gives the rims.' },
  light: { sky: '#a596c4', ground: '#a0683c', intensity: 0.45 },
  shadows: true,
  shadow: { extent: 3.2, mapSize: 2048, centre: '0.3 1.0 -2.0', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])), sung: SUNG(i + 1), means: meaning(i + 1), game: game(i + 1), ...s })) };
const play = { id: 'bandarPlay', build: 'amrai', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "बंदर मामा पहन पजामा", a line a step, as one small film at a feast in a mango orchard when the day goes down (app/stages/amrai.json, app/src/builders/amrai.js). A girl and a small boy wait at a low table under brass lamps. Bandar Mama, a real young monkey, vain and lovable, hangs head down from the bough and points to what he will wear to the feast; ' +
    'he jumps into his striped pajama, strides to the feast, fights with a kurta far too wide, a cap and curled shoes, shows off before a brass plate, pops a steaming rasgulla into his mouth and learns to blow first; then the whole poem twice, sung and paraded; and he shares and goes up into his tree. ' +
    'The lines are sung in Hindi in every language, with the meaning spoken after them in English, Marathi and Odia. The key word stands in the air in Hindi, its meaning small under it. In every step something answers a touch. ' +
    'Words, layout and times come from tools/build/kavitabandar.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: 1 object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
