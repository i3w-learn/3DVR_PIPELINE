#!/usr/bin/env node
/**
 * Lay out "Things that fly" as one day on a green hill over a wide land, and write its place.
 *
 *   node tools/build/thingsthatfly.js     writes app/stages/tekri.json and app/lessons/gk-lkg-things-that-fly.json
 *
 * A boy of five with paper wings on his arms and a little elephant would like to fly. Each thing that flies comes to their hill, big and near, and does what its
 * line says as the line says it. When each word is spoken, in each of the four languages, stands in tools/build/fly-times.json. The play is
 * app/src/builders/tekri.js with its helpers; the land is painted by tools/build/tekri-dharti.js. (The page before this one was app/stages/flysky.json with
 * app/src/builders/udaan.js; those files are kept.)
 *
 * The lesson's words are written HERE, in English and Hindi; Marathi and Odia come from raw/translations/. They are what the lesson has always said, so the clips
 * are the old ones. A clip is named after its step, so adding or moving a step means recording again from that step on. No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'gk-lkg-things-that-fly', STAGE = 'tekri', LANGS = ['en', 'hi', 'mr', 'or'], TITLE = { rows: ['THINGS THAT', 'FLY'], small: 'उड़ने वाली चीज़ें' };
/** `kind`: what happens; `hour`: the light (HOURS in tekri-dhoop.js); `length`: seconds, never less than it was. */
const STEPS = [
  { kind: 'hello', hour: 'morning', length: 8.4, word: TITLE, say: { en: 'Hello kids! Today we will see things that fly in the sky.', hi: 'नमस्ते बच्चो! आज हम आसमान में उड़ने वाली चीज़ें देखेंगे।' } },
  { kind: 'bird', hour: 'early', length: 9.4, word: { rows: ['BIRD'], small: 'पक्षी' }, say: { en: 'This is a bird. A bird flies with its wings.', hi: 'यह पक्षी है। पक्षी अपने पंखों से उड़ता है।' } },
  { kind: 'butterfly', hour: 'fresh', length: 9.4, word: { rows: ['BUTTERFLY'], small: 'तितली' }, say: { en: 'This is a butterfly. It flies from flower to flower.', hi: 'यह तितली है। तितली फूल-फूल पर उड़ती है।' } },
  { kind: 'kite', hour: 'fresh', length: 9.4, word: { rows: ['KITE'], small: 'पतंग' }, say: { en: 'This is a kite. The wind makes the kite fly high.', hi: 'यह पतंग है। हवा से पतंग ऊँची उड़ती है।' } },
  { kind: 'plane', hour: 'blue', length: 10, word: { rows: ['AEROPLANE'], small: 'हवाई जहाज़' }, say: { en: 'This is an aeroplane. It flies people far, far away.', hi: 'यह हवाई जहाज़ है। यह लोगों को दूर-दूर ले जाता है।' } },
  { kind: 'heli', hour: 'blue', length: 11, word: { rows: ['HELICOPTER'], small: 'हेलीकॉप्टर' }, say: { en: 'This is a helicopter. Its blades go round and round.', hi: 'यह हेलीकॉप्टर है। इसके पंखे गोल-गोल घूमते हैं।' } },
  { kind: 'balloon', hour: 'after', length: 9, word: { rows: ['BALLOON'], small: 'गुब्बारा' }, say: { en: 'This is a hot air balloon. It goes up, up, up!', hi: 'यह गर्म हवा का गुब्बारा है। यह ऊपर, ऊपर, ऊपर जाता है!' } },
  { kind: 'rocket', hour: 'late', length: 12, word: { rows: ['ROCKET'], small: 'रॉकेट' }, say: { en: 'This is a rocket. Three, two, one, whoosh! It goes up into space.', hi: 'यह रॉकेट है। तीन, दो, एक, ज़ूम! यह अंतरिक्ष में जाता है।' } },
  { kind: 'no', hour: 'late', length: 9.5, word: { rows: ['NO'], small: 'नहीं' }, say: { en: 'Can an elephant fly? No! An elephant cannot fly. It walks.', hi: 'क्या हाथी उड़ सकता है? नहीं! हाथी उड़ नहीं सकता। वह चलता है।' } },
  { kind: 'last', hour: 'gold', length: 9.6, word: TITLE, say: { en: 'Birds, kites, aeroplanes and balloons. So many things fly in the sky!', hi: 'पक्षी, पतंग, हवाई जहाज़ और गुब्बारे। आसमान में कितनी चीज़ें उड़ती हैं!' } },
];
/** The game: written, never spoken. `after`: a word of the step and how many seconds later its play is over, so that the question can come. Pictures: tools/build/tekri-cards.js. */
const PIC = { wings: 0, wheels: 1, shoes: 2, wind: 3, water: 4, sand: 5, blades: 6, book: 7, chair: 8, rocket: 9, bird: 10, kite: 11, elephant: 12, butterfly: 13, plane: 14 };
const NAMES = {
  en: { wings: 'wings', wheels: 'wheels', shoes: 'shoes', wind: 'wind', water: 'water', sand: 'sand', blades: 'blades', book: 'book', chair: 'chair', rocket: 'rocket', bird: 'bird', kite: 'kite', elephant: 'elephant', butterfly: 'butterfly', plane: 'aeroplane' },
  hi: { wings: 'पंख', wheels: 'पहिए', shoes: 'जूते', wind: 'हवा', water: 'पानी', sand: 'रेत', blades: 'पंखे', book: 'किताब', chair: 'कुर्सी', rocket: 'रॉकेट', bird: 'पक्षी', kite: 'पतंग', elephant: 'हाथी', butterfly: 'तितली', plane: 'हवाई जहाज़' },
  mr: { wings: 'पंख', wheels: 'चाके', shoes: 'बूट', wind: 'वारा', water: 'पाणी', sand: 'वाळू', blades: 'पाती', book: 'पुस्तक', chair: 'खुर्ची', rocket: 'रॉकेट', bird: 'पक्षी', kite: 'पतंग', elephant: 'हत्ती', butterfly: 'फुलपाखरू', plane: 'विमान' },
  or: { wings: 'ଡେଣା', wheels: 'ଚକ', shoes: 'ଜୋତା', wind: 'ପବନ', water: 'ପାଣି', sand: 'ବାଲି', blades: 'ପଙ୍ଖା', book: 'ବହି', chair: 'ଚୌକି', rocket: 'ରକେଟ୍', bird: 'ପକ୍ଷୀ', kite: 'ଗୁଡ଼ି', elephant: 'ହାତୀ', butterfly: 'ପ୍ରଜାପତି', plane: 'ଉଡ଼ାଜାହାଜ' },
};
const SAID = { en: { yes: 'Yes!', wrong: 'Look once more!' }, hi: { yes: 'हाँ!', wrong: 'फिर से देखो!' }, mr: { yes: 'हो!', wrong: 'पुन्हा बघ!' }, or: { yes: 'ହଁ!', wrong: 'ଆଉଥରେ ଦେଖ!' } };
const ASK = {
  bird: { cards: ['wheels', 'wings', 'shoes'], right: 'wings', after: ['wings', 4.4], en: 'What does a bird fly with?', hi: 'पक्षी किससे उड़ता है?', mr: 'पक्षी कशाने उडतो?', or: 'ପକ୍ଷୀ କେଉଁଥିରେ ଉଡ଼େ?' },
  kite: { cards: ['wind', 'water', 'sand'], right: 'wind', after: ['high', 3.5], en: 'What makes the kite fly?', hi: 'पतंग किससे उड़ती है?', mr: 'पतंग कशाने उडतो?', or: 'ଗୁଡ଼ି କେଉଁଥିରେ ଉଡ଼େ?' },
  heli: { cards: ['book', 'chair', 'blades'], right: 'blades', after: ['round', 5.2], en: 'What goes round and round?', hi: 'गोल-गोल क्या घूमता है?', mr: 'गोल गोल काय फिरते?', or: 'କ’ଣ ଗୋଲ ଗୋଲ ଘୂରେ?' },
  rocket: { cards: ['bird', 'rocket', 'kite'], right: 'rocket', after: ['go', 6.0], en: 'Which one goes into space?', hi: 'अंतरिक्ष में कौन जाता है?', mr: 'अंतराळात कोण जाते?', or: 'ମହାକାଶକୁ କିଏ ଯାଏ?' },
  no: { cards: ['elephant', 'butterfly', 'plane'], right: 'elephant', after: ['walks', 4.6], en: 'Who cannot fly?', hi: 'कौन उड़ नहीं सकता?', mr: 'कोण उडू शकत नाही?', or: 'କିଏ ଉଡ଼ିପାରେ ନାହିଁ?' },
};
const game = (kind, T) => { const a = ASK[kind]; if (!a) return {}; const yours = Object.fromEntries(LANGS.map((l) => [l, Math.round((T[a.after[0]][l] + a.after[1]) * 100) / 100])); return { yours, game: { cards: a.cards.map((c) => PIC[c]), right: a.cards.indexOf(a.right), ...Object.fromEntries(LANGS.map((l) => [l, { ask: a[l], ...SAID[l], names: Object.fromEntries(a.cards.map((c) => [PIC[c], NAMES[l][c]])) }])) } }; };
const TIMES = JSON.parse(await fs.readFile(new URL('./fly-times.json', import.meta.url), 'utf8'));
const plan = { steps: STEPS.map(({ kind, hour, length, word }, i) => { const T = TIMES[`s${String(i + 1).padStart(2, '0')}`]; const g = game(kind, T); /* a question, time to think, the right card by itself, and four seconds of joy: at least as long as it was */ return { kind, hour, length: g.yours ? Math.max(length, Math.ceil((Math.max(...Object.values(g.yours)) + 1.35 + 5.2 + 4.5) * 10) / 10) : length, word, ...g, say: Object.fromEntries(LANGS.map((l) => [l, Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[l]]))])) }; }) };

const stage = {
  id: STAGE,
  _comment: 'A round green hill over a river, fields, a town with an airfield, and the sea. Sky, land and everything in it are the play\'s own (app/src/builders/tekri.js and its helpers); the play also turns the colour, strength and direction of these lights from hour to hour and puts them back when it ends. WRITTEN BY tools/build/thingsthatfly.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes, glass and paint: the sky that is seen is the play\'s.' },
  sun: { position: '-7 6 5', color: '#ffdcae', intensity: 2.6, _comment: 'Turned by the play from hour to hour.' },
  light: { sky: '#cfe0f0', ground: '#7e8a52', intensity: 0.8 },
  fog: { color: '#dfe4e2', near: 400, far: 3000 },
  shadows: true, shadow: { extent: 9, mapSize: 2048, centre: '-0.4 0.8 -4', contact: 0 },
  start: { position: '0 0.84 0', facing: 0 }, props: [],
};
const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse).catch(() => null), { steps, add: step } = stepsFor(LESSON, await loadTables(), old), play = { id: 'tekriPlay', build: 'tekri', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach((s, i) => step(s.say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('gk-lkg-things-that-fly'), ...(old?.next ? { next: old.next } : {}),
  notes: 'Things that fly, one day on a green hill over a river, fields, a town with an airfield and the sea. A boy of five with paper wings on his arms and a little elephant would like to fly. BIRD: a roller beats its wings in great slow strokes, glides and lands feet first on a post. BUTTERFLY: sits on one flower, a second, a third. KITE: the wind comes over the grass, the kite climbs on its line and pulls. AEROPLANE: comes up from the airfield, faces at every window, folds its wheels and flies far away. HELICOPTER: its blades begin one by one. BALLOON: rises at each "up". ROCKET: three, two, one over the sea. NO: the little elephant runs, flaps his ears, jumps, sits down with a bump and walks proudly on. After five lines one question with three cards, and each right one folds itself into a paper bird that goes round over the tree. One name a step in one place. The place is app/stages/tekri.json, the play app/src/builders/tekri.js; when each word is spoken stands in tools/build/fly-times.json. Words, layout and times come from tools/build/thingsthatfly.js: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
