#!/usr/bin/env node
/**
 * The Lion and the Mouse (शेर और चूहा) as a small film in a clearing of an Indian forest on a hot golden
 * afternoon, and its place.
 *
 *   node tools/build/storylion.js    writes app/stages/vanraj.json
 *                                    and app/lessons/eng-lkg-story-lion-mouse.json
 *
 * The place and the play are app/src/builders/vanraj.js and its helpers: an old banyan with hanging roots and a
 * mouse's door at its foot, a flat warm rock, dry golden grass, sunlight that wanders in spots over earth and fur; a
 * young king of a lion, huge, and a field mouse with a red thread round his neck, tiny.
 *
 *   1 hello   he bows, and what looked like a tuft in his mane is the mouse, who waves
 *   2 SLEEP   a yawn, a stretch like a cat, he kneads the warm rock and sinks down; a leaf goes up and down before his nose
 *   3 UP!     out of his door, up the tail, over the back, a slide down the mane, and once more
 *   4 ANGRY   an ear, an eye, up he goes; full cheeks and a huff; his paw comes down like a gentle cage
 *   5 PLEASE  near: he sits on the open paw with folded hands      6 GO   the laugh shakes the leaves; the hand is laid down
 *   7 NET     some days go by; a net of thick rope falls out of the tree on him, he pulls, it only gets tighter
 *   8 ROAR    twice; the grass lies down, egrets rise, and at the far small door somebody listens
 *   9 HELP    his ears turn, he runs round the rock through the grass: "I will help you!"
 *  10 SNIP!   near: he gnaws three ropes through, each springs open on its "snip" (the one a child touches is next)
 *  11 FREE    out he comes, the net slides off; he shakes his mane and stretches
 *  12 THANK YOU  nose to nose; then the ride on the mane through the evening      13 BE KIND  the two in the evening, fireflies
 *
 * THE GAME ("Light the firefly lamps", vanraj-khel.js): in the steps 2, 4, 7, 9 and 13 three picture cards rise when all is said; the right one fills
 * one more lantern flower in the banyan with fireflies, and it lights by itself if nobody touches it. Its texts are GAME below: written, never spoken.
 *
 * The story is SPOKEN, in four languages, and every act lies on its spoken word: when each word is said stands in
 * tools/build/lion-times.json, and nowhere else.
 *
 * What the voice says is written HERE, in English and Hindi; Marathi and Odia come from raw/translations/ (keyed by
 * the English). A clip is named after its step. No hunter is ever seen: only the net.
 *
 * (The play of two toys that was here before, sherchooha.js on the page sherchooha.json, is still there; no lesson uses it.)
 *
 * The sheet asked for: "In a jungle, a tiny mouse bites through the net to free the big lion", and "कहानी: शेर और चूहा".
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-story-lion-mouse';
const STAGE = 'vanraj';
const LANGS = ['en', 'hi', 'mr', 'or'];

/** What is said, the act that plays it, the word that stands in the sky and the spoken word it comes on, the least a step lasts, and how long the act goes on after the last spoken word (seconds). */
const STEPS = [
  { act: 'hello', least: 9, rest: 2.6, word: ['THE LION\nAND THE MOUSE', 'शेर और चूहा'], at: 'lion', say: { en: 'Hello kids! Let us hear a story. It is called The Lion and the Mouse.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है शेर और चूहा।' } },
  { act: 'sleep', least: 8, rest: 3, word: ['SLEEP', 'सोना'], at: 'sleep', say: { en: 'One hot afternoon, a big lion was sleeping under a tree in the jungle.', hi: 'एक गर्म दोपहर, जंगल में एक बड़ा शेर पेड़ के नीचे सो रहा था।' } },
  { act: 'play', least: 9.5, rest: 6.4, word: ['UP!', 'ऊपर!'], at: 'up', say: { en: 'A little mouse came out to play. He ran up and down, right over the lion!', hi: 'एक छोटा चूहा खेलने निकला। वह शेर के ऊपर इधर-उधर दौड़ने लगा!' } },
  { act: 'angry', least: 10, rest: 3.4, word: ['ANGRY', 'गुस्सा'], at: 'angry', say: { en: 'The lion woke up. He was angry! He caught the little mouse with his big paw.', hi: 'शेर जाग गया। उसे गुस्सा आया! उसने अपने बड़े पंजे से छोटे चूहे को पकड़ लिया।' } },
  { act: 'please', least: 8.5, rest: 3.2, word: ['PLEASE', 'कृपया'], at: 'please', say: { en: '"Please let me go," said the mouse. "One day, I will help you."', hi: 'चूहा बोला, "कृपया मुझे छोड़ दो। एक दिन मैं तुम्हारी मदद करूँगा।"' } },
  { act: 'laugh', least: 10, rest: 5.4, word: ['GO', 'जाओ'], at: 'go', say: { en: 'The lion laughed. "How can a little mouse help me?" But he let the mouse go.', hi: 'शेर हँसा। "एक छोटा चूहा मेरी क्या मदद करेगा?" पर उसने चूहे को छोड़ दिया।' } },
  { act: 'net', least: 10.5, rest: 2, word: ['NET', 'जाल'], at: 'net', say: { en: 'Some days later, a hunter\'s net fell on the lion. He was caught! He could not get out.', hi: 'कुछ दिन बाद, शेर पर शिकारी का जाल गिरा। शेर फँस गया! वह बाहर नहीं निकल पाया।' } },
  { act: 'roar', least: 7.5, rest: 3.4, word: ['ROAR', 'दहाड़'], at: 'roar1', say: { en: 'The lion roared and roared for help.', hi: 'शेर मदद के लिए ज़ोर-ज़ोर से दहाड़ने लगा।' } },
  { act: 'help', least: 10, rest: 2, word: ['HELP', 'मदद'], at: 'help', say: { en: 'The little mouse heard him. He ran to the lion and said, "I will help you!"', hi: 'छोटे चूहे ने उसकी आवाज़ सुनी। वह दौड़कर शेर के पास आया और बोला, "मैं तुम्हारी मदद करूँगा!"' } },
  { act: 'snip', least: 10.5, rest: 2.6, word: ['SNIP!', 'कट!'], at: 'snip1', say: { en: 'He bit the ropes with his sharp teeth. Snip, snip, snip! He made a big hole.', hi: 'उसने अपने तेज़ दाँतों से रस्सियाँ कुतर दीं। कट, कट, कट! उसने एक बड़ा छेद बना दिया।' } },
  { act: 'free', least: 8, rest: 3.6, word: ['FREE', 'आज़ाद'], at: 'free', say: { en: 'The lion came out of the net. He was free!', hi: 'शेर जाल से बाहर आ गया। वह आज़ाद हो गया!' } },
  { act: 'friends', least: 10, rest: 5, word: ['THANK YOU', 'धन्यवाद'], at: 'thank', say: { en: '"Thank you, little friend!" said the lion. From that day, they were good friends.', hi: 'शेर बोला, "धन्यवाद, छोटे दोस्त!" उस दिन से वे अच्छे दोस्त बन गए।' } },
  { act: 'kind', least: 10.5, rest: 2, word: ['BE KIND', 'दया करो'], at: 'kind', say: { en: 'Be kind to everyone. No one is too small to help. A kindness is never wasted.', hi: 'सब पर दया करो। कोई भी मदद करने के लिए छोटा नहीं होता। भलाई कभी बेकार नहीं जाती।' } },
];

/**
 * The game: what is asked in a step, what is said to the right card, and the three cards: which picture on the sheet (tools/build/vanraj-cards.js), which
 * word. `after`: from which spoken word on, and how long after it, the question may come: when what it asks about has been seen. English, Hindi, Marathi, Odia.
 */
const GAME = {
  wrong: ['Look again!', 'फिर से देखो!', 'पुन्हा बघ!', 'ପୁଣି ଦେଖ!'],
  2: { after: ['sleep', 2.2], ask: ['Who is sleeping?', 'कौन सो रहा है?', 'कोण झोपलंय?', 'କିଏ ଶୋଇଛି?'], yes: ['Yes! The lion!', 'हाँ! शेर!', 'हो! सिंह!', 'ହଁ! ସିଂହ!'], right: 1, cards: [1, 0, 2], names: [['mouse', 'चूहा', 'उंदीर', 'ମୂଷା'], ['lion', 'शेर', 'सिंह', 'ସିଂହ'], ['deer', 'हिरन', 'हरीण', 'ହରିଣ']] },
  4: { after: ['caught', 2.2], ask: ['How does the lion feel?', 'शेर को कैसा लग रहा है?', 'सिंहाला कसं वाटतंय?', 'ସିଂହକୁ କେମିତି ଲାଗୁଛି?'], yes: ['Yes! He is angry!', 'हाँ! उसे गुस्सा आया!', 'हो! त्याला राग आला!', 'ହଁ! ସେ ରାଗିଛି!'], right: 2, cards: [4, 5, 3], names: [['happy', 'खुश', 'आनंदी', 'ଖୁସି'], ['sleepy', 'नींद', 'झोप', 'ନିଦ'], ['angry', 'गुस्सा', 'राग', 'ରାଗ']] },
  7: { after: ['cannot', 1.2], ask: ['What fell on the lion?', 'शेर पर क्या गिरा?', 'सिंहावर काय पडलं?', 'ସିଂହ ଉପରେ କ\'ଣ ପଡ଼ିଲା?'], yes: ['Yes! A net!', 'हाँ! जाल!', 'हो! जाळं!', 'ହଁ! ଜାଲ!'], right: 0, cards: [6, 8, 7], names: [['net', 'जाल', 'जाळं', 'ଜାଲ'], ['rain', 'बारिश', 'पाऊस', 'ବର୍ଷା'], ['leaf', 'पत्ता', 'पान', 'ପତ୍ର']] },
  9: { after: ['end', 1.1], ask: ['Who comes to help?', 'मदद करने कौन आया?', 'मदतीला कोण आलं?', 'ସାହାଯ୍ୟ କରିବାକୁ କିଏ ଆସିଲା?'], yes: ['Yes! The little mouse!', 'हाँ! छोटा चूहा!', 'हो! छोटा उंदीर!', 'ହଁ! ଛୋଟ ମୂଷା!'], right: 2, cards: [9, 2, 1], names: [['bird', 'चिड़िया', 'पक्षी', 'ଚଢ଼େଇ'], ['deer', 'हिरन', 'हरीण', 'ହରିଣ'], ['mouse', 'चूहा', 'उंदीर', 'ମୂଷା']] },
  13: { after: ['wasted', 2.4], ask: ['Who can help a friend?', 'दोस्त की मदद कौन कर सकता है?', 'मित्राला कोण मदत करू शकतं?', 'ସାଙ୍ଗକୁ କିଏ ସାହାଯ୍ୟ କରିପାରିବ?'], yes: ['Yes! Everyone!', 'हाँ! हम सब!', 'हो! आपण सगळे!', 'ହଁ! ଆମେ ସମସ୍ତେ!'], right: 1, cards: [11, 10, 12], names: [['big ones', 'सिर्फ़ बड़े', 'फक्त मोठे', 'ବଡ଼ମାନେ'], ['everyone', 'सब', 'सगळे', 'ସମସ୍ତେ'], ['nobody', 'कोई नहीं', 'कोणी नाही', 'କେହି ନୁହେଁ']] },
};
/** So long a question stands: time to look, to choose (and to choose again), before the right card lights by itself 4.5 s before the end. */
const ASKED = 10.4;

/** When each word is spoken, and how long each clip is. */
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'lion-times.json'), 'utf8'));
const r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
/** A step lasts as long as it always did, and at least until its longest clip has been heard and its act is over. */
const lengthOf = (i) => r2(Math.max(STEPS[i].least, Math.max(...HEARD[i]) + STEPS[i].rest, ...Object.values(yours(i) ?? {}).map((v) => v + ASKED)));
/** The second at which the question comes, in each language: when all has been said, and what it asks about has been seen. */
function yours(i) { const g = GAME[i + 1]; if (!g) return undefined; const [word, late] = g.after, at = TIMES[`s${two(i + 1)}`]; return Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(HEARD[i][l] + 0.35, (at[word]?.[lang] ?? HEARD[i][l]) + late))])); }
/** What a step knows of the game. */
function game(i) { const g = GAME[i + 1]; return g && { right: g.right, cards: g.cards, ...Object.fromEntries(LANGS.map((lang, l) => [lang, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: g.names.map((w) => w[l]) }])) }; }

const stage = {
  id: STAGE,
  _comment:
    'A clearing in an Indian forest on a hot golden afternoon, for the story "The Lion and the Mouse". Ground, rock, banyan, grass, hills and sky are all the play\'s own ' +
    '(app/src/builders/vanraj.js and its helpers), and so is how the light changes. WRITTEN BY tools/build/storylion.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.4, _comment: 'Only for the shine on a wet nose and in eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-5.2 7.6 4.0', color: '#ffd291', intensity: 3.35, _comment: 'High on the left and a little before the picture: faces are in it, and shadows fall to the right, away from us.' },
  light: { sky: '#d3cfc4', ground: '#b07a42', intensity: 0.8 },
  shadows: true,
  shadow: { extent: 3.4, mapSize: 2048, centre: '0.3 0.8 -2.4', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null), { steps, add: step } = stepsFor(LESSON, await loadTables(), old);
const plan = { steps: STEPS.map(({ act, word, at }, i) => ({ number: i + 1, act, word, length: lengthOf(i), at: TIMES[`s${two(i + 1)}`], yours: yours(i), game: game(i), wordAt: TIMES[`s${two(i + 1)}`][at], clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])) })) };
const play = { id: 'play', build: 'vanraj', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0', sound: 'bigroar.mp3' };
STEPS.forEach(({ say }, i) => step(say, Math.round(lengthOf(i) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-lkg-story-lion-mouse'),
  notes:
    'The Lion and the Mouse, one beat of the story a step, as one small film in a clearing of an Indian forest on a hot golden afternoon (app/stages/vanraj.json, app/src/builders/vanraj.js). ' +
    'A huge young lion greets with the tiny mouse in his mane; he stretches and falls asleep on his warm rock; the mouse runs up his tail and slides down his mane; the lion wakes, puffs up his cheeks and lays his paw round him like a cage; the mouse begs on the open paw; the lion laughs and lets him go; ' +
    'a net falls (no hunter is seen), he roars, the mouse hears, comes and bites three ropes through; he is free, they are friends; the last step is the moral: be kind to everyone. ' +
    'Each act lies on its spoken word in every language (tools/build/lion-times.json). In every step something answers a touch; in the tenth each rope a child touches is bitten through next. After the steps 2, 4, 7, 9 and 13 three picture cards ask one small thing, and each right one lights a firefly lamp in the tree. ' +
    'Covers the sheet\'s "Story: The Lion and the Mouse" and the Hindi "कहानी: शेर और चूहा". Words, layout and times come from tools/build/storylion.js: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) {
  const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`);
  if (s.duration < STEPS[i].least * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`);
}
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
