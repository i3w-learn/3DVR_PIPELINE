#!/usr/bin/env node
/**
 * "Safe on the road" (सड़क सुरक्षा) as one small film in a calm street of a small town after a morning rain,
 * and its place.
 *
 *   node tools/build/roadsafety.js    writes app/stages/sadak.json
 *                                     and app/lessons/evs-lkg-road-safety.json
 *
 * The place and the play are app/src/builders/sadak.js and its helpers: a wet two-lane road seen from the
 * footpath, painted kerb stones, a zebra crossing, a traffic light with a push button, shops with awnings and a
 * school gate on the other side. A girl of six with her school bag, her grandfather with his walking stick, and a
 * street dog who waits at the crossing better than anybody.
 *
 *   1 hello   they come out of the lane; she waves; the dog joins them
 *   2 LIGHT   the traffic light near: each lamp glows on its own word and lies on the wet ground
 *   3 STOP    red: auto-rickshaw, car and bus brake softly behind their line
 *   4 READY   yellow: the engines hum, both hands on the handle bar
 *   5 GO      green: they roll off; the three wait on the footpath
 *   6 ZEBRA   the crossing near, its stripes shine one after the other, toes stand before the kerb
 *   7 LOOK    over the girl's shoulder: right, left and right again, each on its word; right is right for the child too
 *   8 HOLD HANDS   red for the cars: hand in hand from stripe to stripe, the dog walks too
 *   9 FOOTPATH     along the near footpath, a hopscotch of sun spots, the cars behind on their road
 *  10 HELMET  a scooter stands at the kerb; the boy puts his helmet on before they ride; click; off they go
 *  11 BE SAFE stop, look, cross once more; at the school gate all three wave
 *
 * THE GAME ("Light the lanterns of the school gate", sadak-khel.js): in the steps 3, 5, 6, 8 and 10 three picture cards rise when all is said;
 * the right one lights one more lantern over the gate, and it lights by itself if nobody touches it. Its texts are GAME below: written, never spoken.
 *
 * TRUE, and checked in every step: traffic in India drives on the LEFT; red is on top, yellow in the middle, green
 * below, and only one of them is lit; while the cars have green nobody crosses; when people walk, the cars have
 * red and stand behind their line; nobody steps off the footpath before all three looks.
 *
 * What the voice says is written HERE, in English and Hindi; Marathi and Odia come from raw/translations/ (keyed by
 * the English). A clip is named after its step. When each word is spoken stands in tools/build/road-times.json, and
 * nowhere else.
 *
 * (The street of toys that was here before, roadlife.js on the page roadcrossing.json, is still there; no lesson uses it.)
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-road-safety';
const STAGE = 'sadak';
const LANGS = ['en', 'hi', 'mr', 'or'];

/** What is said, the act that plays it, the word that stands in the sky (its lines, and the Hindi under it) and the spoken word it comes on, the least a step lasts, and how long the act goes on after the last spoken word (seconds). */
const STEPS = [
  { act: 'hello', least: 8.5, rest: 1.6, word: ['ROAD\nSAFETY', 'सड़क सुरक्षा'], at: 'road', say: { en: 'Hello kids! Today we will learn how to stay safe on the road.', hi: 'नमस्ते बच्चो! आज हम सीखेंगे कि सड़क पर सुरक्षित कैसे रहें।' } },
  { act: 'light', least: 9.5, rest: 2.4, word: ['TRAFFIC\nLIGHT', 'ट्रैफ़िक लाइट'], at: 'light', say: { en: 'This is a traffic light. It has three lights: red, yellow and green.', hi: 'यह ट्रैफ़िक लाइट है। इसमें तीन बत्तियाँ हैं: लाल, पीली और हरी।' } },
  { act: 'stop', least: 8, rest: 2.6, hue: 'red', word: ['STOP', 'रुको'], at: 'stop', say: { en: 'Red light means stop. All the cars stop.', hi: 'लाल बत्ती का मतलब है — रुको। सारी गाड़ियाँ रुक जाती हैं।' } },
  { act: 'ready', least: 6.5, rest: 2.6, hue: 'amber', word: ['GET READY', 'तैयार'], at: 'ready', say: { en: 'Yellow light means get ready.', hi: 'पीली बत्ती का मतलब है — तैयार हो जाओ।' } },
  { act: 'go', least: 8, rest: 3, hue: 'green', word: ['GO', 'चलो'], at: 'go', say: { en: 'Green light means go. Now the cars can go.', hi: 'हरी बत्ती का मतलब है — चलो। अब गाड़ियाँ चल सकती हैं।' } },
  { act: 'zebra', least: 9, rest: 1.8, word: ['ZEBRA\nCROSSING', 'ज़ेबरा क्रॉसिंग'], at: 'zebra', say: { en: 'This is a zebra crossing. We cross the road only at the zebra crossing.', hi: 'यह ज़ेबरा क्रॉसिंग है। हम सड़क हमेशा ज़ेबरा क्रॉसिंग से ही पार करते हैं।' } },
  { act: 'look', least: 8.5, rest: 1.8, word: ['LOOK', 'देखो'], at: 'right1', say: { en: 'Before we cross, we look right, look left, and look right again.', hi: 'पार करने से पहले हम दाएँ देखते हैं, बाएँ देखते हैं, और फिर से दाएँ देखते हैं।' } },
  { act: 'hands', least: 12.5, rest: 3.4, word: ['HOLD HANDS', 'हाथ पकड़ो'], at: 'hold', say: { en: "We hold a grown-up's hand and walk across. We never run on the road.", hi: 'हम बड़ों का हाथ पकड़कर सड़क पार करते हैं। सड़क पर कभी दौड़ते नहीं।' } },
  { act: 'footpath', least: 9.8, rest: 3, word: ['FOOTPATH', 'फ़ुटपाथ'], at: 'footpath', say: { en: 'We walk on the footpath, not on the road.', hi: 'हम फ़ुटपाथ पर चलते हैं, सड़क पर नहीं।' } },
  { act: 'helmet', least: 8.5, rest: 2.6, word: ['HELMET', 'हेलमेट'], at: 'helmet', say: { en: 'On a scooter or a bike, we always wear a helmet.', hi: 'स्कूटर या बाइक पर हम हमेशा हेलमेट पहनते हैं।' } },
  { act: 'safe', least: 9, rest: 6.2, word: ['BE SAFE', 'सुरक्षित रहो'], at: 'safe', say: { en: 'Stop, look, and then cross. Be safe on the road, kids!', hi: 'रुको, देखो, फिर पार करो। सड़क पर सुरक्षित रहो, बच्चो!' } },
];

/**
 * The questions, by step, each text in English, Hindi, Marathi and Odia. `after`: the spoken word, and how many seconds after it the child's turn may begin
 * (never before the clip is over). `cards`: the pictures on the sheet sadak_cards.webp (tools/build/road-cards.js), `right`: which one is right.
 */
const GAME = {
  wrong: ['Look again!', 'फिर से देखो!', 'पुन्हा बघा!', 'ଆଉ ଥରେ ଦେଖ!'],
  3: { after: ['stand', 1.6], right: 0, cards: [0, 1, 2], ask: ['What do we do at red?', 'लाल बत्ती पर क्या करते हैं?', 'लाल दिव्यावर काय करतो?', 'ଲାଲ ଆଲୁଅରେ କଣ କରୁ?'], yes: ['Yes! Red means stop!', 'हाँ! लाल मतलब रुको!', 'हो! लाल म्हणजे थांबा!', 'ହଁ! ଲାଲ ମାନେ ରୁହ!'], names: [['Stop', 'रुको', 'थांबा', 'ରୁହ'], ['Go', 'चलो', 'चला', 'ଚାଲ'], ['Run', 'दौड़ो', 'पळा', 'ଦୌଡ଼']] },
  5: { after: ['roll', 4.4], right: 1, cards: [3, 1, 0], ask: ['What does green say?', 'हरी बत्ती क्या कहती है?', 'हिरवा दिवा काय सांगतो?', 'ସବୁଜ ଆଲୁଅ କଣ କହେ?'], yes: ['Yes! Green says go!', 'हाँ! हरी कहती है चलो!', 'हो! हिरवा सांगतो चला!', 'ହଁ! ସବୁଜ କହେ ଚାଲ!'], names: [['Sleep', 'सोओ', 'झोपा', 'ଶୁଅ'], ['Go', 'चलो', 'चला', 'ଚାଲ'], ['Stop', 'रुको', 'थांबा', 'ରୁହ']] },
  6: { after: ['again', 1.4], right: 0, cards: [4, 5, 6], ask: ['Where do we cross?', 'सड़क कहाँ से पार करते हैं?', 'रस्ता कुठून ओलांडतो?', 'ରାସ୍ତା କେଉଁଠି ପାର ହେଉ?'], yes: ['Yes! At the zebra crossing!', 'हाँ! ज़ेबरा क्रॉसिंग से!', 'हो! झेब्रा क्रॉसिंगवरून!', 'ହଁ! ଜେବ୍ରା କ୍ରସିଂରେ!'], names: [['Zebra', 'ज़ेबरा', 'झेब्रा', 'ଜେବ୍ରା'], ['Cars', 'गाड़ियाँ', 'गाड्या', 'ଗାଡ଼ି'], ['Bend', 'मोड़', 'वळण', 'ମୋଡ଼']] },
  8: { after: ['walk', 8.0], right: 2, cards: [2, 7, 8], ask: ['How do we cross?', 'सड़क कैसे पार करते हैं?', 'रस्ता कसा ओलांडतो?', 'ରାସ୍ତା କିପରି ପାର ହେଉ?'], yes: ['Yes! Hand in hand!', 'हाँ! हाथ पकड़कर!', 'हो! हात धरून!', 'ହଁ! ହାତ ଧରି!'], names: [['Run', 'दौड़कर', 'पळत', 'ଦୌଡ଼ି'], ['Alone', 'अकेले', 'एकटे', 'ଏକା'], ['Hands', 'हाथ', 'हात', 'ହାତ']] },
  10: { after: ['helmet', 3.1], right: 1, cards: [9, 10, 11], ask: ['What do we put on our head?', 'सिर पर क्या पहनते हैं?', 'डोक्यावर काय घालतो?', 'ମୁଣ୍ଡରେ କଣ ପିନ୍ଧୁ?'], yes: ['Yes! A helmet!', 'हाँ! हेलमेट!', 'हो! हेल्मेट!', 'ହଁ! ହେଲମେଟ!'], names: [['Bucket', 'बाल्टी', 'बादली', 'ବାଲ୍ଟି'], ['Helmet', 'हेलमेट', 'हेल्मेट', 'ହେଲମେଟ'], ['Cap', 'टोपी', 'टोपी', 'ଟୋପି']] },
};
/** The longest a turn takes: the cards rise, the child has its time, the right card lights by itself, and what it lights is seen. */
const ASKED = 10.4;

/** When each word is spoken, and how long each clip is. */
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'road-times.json'), 'utf8'));
const r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
/** A step lasts as long as it always did, and at least until its longest clip has been heard and its act is over. */
const lengthOf = (i) => r2(Math.max(STEPS[i].least, Math.max(...HEARD[i]) + STEPS[i].rest, ...Object.values(yours(i) ?? {}).map((v) => v + ASKED)));
/** When the child's turn begins, by language. */
function yours(i) { const g = GAME[i + 1]; if (!g) return undefined; const [word, late] = g.after, at = TIMES[`s${two(i + 1)}`]; if (!at[word]) throw new Error(`step ${i + 1} has no word ${word}`); return Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(HEARD[i][l] + 0.35, (at[word][lang] ?? at[word]) + late))])); }
/** The question of step `i`, as sadak-khel.js wants it. */
function game(i) { const g = GAME[i + 1]; return g && { right: g.right, cards: g.cards, ...Object.fromEntries(LANGS.map((lang, l) => [lang, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: g.names.map((w) => w[l]) }])) }; }

const stage = {
  id: STAGE,
  _comment:
    'A calm street of a small town in India after a morning rain, for "Safe on the road". Road, footpath, kerb, crossing, traffic lights, shops, trees and sky are all the play\'s own ' +
    '(app/src/builders/sadak.js and its helpers), and so are the vehicles and the people. WRITTEN BY tools/build/roadsafety.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Only for the shine on paint, glass and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-6.0 4.0 3.7', color: '#ffcf94', intensity: 3.25, _comment: 'A low warm sun on the left after the rain, a little behind the child: faces are in it, and long shadows fall to the right over the road.' },
  light: { sky: '#b9cbe4', ground: '#8a7b68', intensity: 0.92 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0.4 0.7 -3.0', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null), { steps, add: step } = stepsFor(LESSON, await loadTables(), old);
const plan = { steps: STEPS.map(({ act, word, hue }, i) => ({ number: i + 1, act, word, hue, length: lengthOf(i), yours: yours(i), game: game(i), at: TIMES[`s${two(i + 1)}`], wordAt: TIMES[`s${two(i + 1)}`][STEPS[i].at], clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])) })) };
const play = { id: 'play', build: 'sadak', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => step(say, Math.round(lengthOf(i) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-lkg-road-safety'),
  notes:
    'Safe on the road, one beat a step, as one small film in a calm street of a small town after a morning rain (app/stages/sadak.json, app/src/builders/sadak.js). ' +
    'A girl with her school bag, her grandfather with his walking stick and a patient street dog stand at a crossing. The traffic light comes near and lights red, yellow and green on its words; ' +
    'at red an auto-rickshaw, a car and a bus brake behind their line, at yellow they get ready, at green they go. ' +
    'Traffic drives on the left, one lamp is lit at a time, and nobody is ever on the road while the cars have green. ' +
    'They look right, left and right again over the girl\'s own shoulder, cross hand in hand while the cars stand at red, hop along the footpath, ' +
    'watch a boy put his helmet on, and wave at the school gate. Five small questions each light a lantern over that gate. ' +
    'The push button on the pole really works: the light changes in its true order and the traffic obeys. ' +
    'Each act lies on its spoken word in every language (tools/build/road-times.json). Words, layout and times come from tools/build/roadsafety.js: change them there.',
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
