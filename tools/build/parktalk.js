#!/usr/bin/env node
/**
 * "Picture talk: the park": one living city park in the golden hour after rain, to look at and to talk about.
 *
 *   node tools/build/parktalk.js    rewrites app/stages/upvan.json and app/lessons/eng-lkg-picture-talk-park.json
 *
 * All eight things are there from the first second and never stand still: a swing under an old bough, a slide into sand, a seesaw, a fountain, an ice cream cart, a
 * lady with her dog, a gardener, two children with a kite. At "What do you see?" nothing is pointed out, so that the child can look and find; at "I see a ..." it
 * sits close to that thing, the word comes, and the thing does what the voice says at the moment it is said. In the last step each is named once more and all wave.
 *
 * What is said is not changed by this tool and no step is shorter than it was: both are checked below. When each thing is said, in each language, stands in
 * parktalk-times.json. Place, people, water and physics: app/src/builders/upvan.js and its helpers.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-picture-talk-park', STAGE = 'upvan', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./parktalk-times.json', import.meta.url), 'utf8'));
/** What happens, the word that stands, how long the step was before this tool (ms): none may be shorter. */
const STEPS = [['hello', 'PARK', 'पार्क', 10500], ['swing', 'SWING', 'झूला', 11000], ['slide', 'SLIDE', 'फिसलपट्टी', 11500], ['seesaw', 'SEESAW', 'सी-सॉ', 9500], ['fountain', 'FOUNTAIN', 'फव्वारा', 10500], ['icecream', 'ICE CREAM', 'आइसक्रीम', 12000], ['dog', 'DOG', 'कुत्ता', 12000], ['gardener', 'GARDENER', 'माली', 10500], ['kite', 'KITE', 'पतंग', 11000], ['bye', 'PARK', 'पार्क', 14500]];
/** What the cards ask: the name in each language, as the voice says it. Written, never spoken. */
const SAY = { en: { swing: 'swing', seesaw: 'seesaw', fountain: 'fountain', dog: 'dog', kite: 'kite', ask: (w) => `Find the ${w}!`, yes: (w) => `Yes! The ${w}!`, wrong: 'Look again!' }, hi: { swing: 'झूला', seesaw: 'सी-सॉ', fountain: 'फव्वारा', dog: 'कुत्ता', kite: 'पतंग', ask: (w) => `${w} ढूँढो!`, yes: (w) => `हाँ! ${w}!`, wrong: 'फिर से देखो!' }, mr: { swing: 'झोका', seesaw: 'सी-सॉ', fountain: 'कारंजं', dog: 'कुत्रा', kite: 'पतंग', ask: (w) => `${w} शोधा!`, yes: (w) => `हो! ${w}!`, wrong: 'पुन्हा पाहा!' }, or: { swing: 'ଦୋଳି', seesaw: 'ସି-ସ', fountain: 'ଫୁଆରା', dog: 'କୁକୁର', kite: 'ଗୁଡ଼ି', ask: (w) => `${w} ଖୋଜ!`, yes: (w) => `ହଁ! ${w}!`, wrong: 'ଆଉ ଥରେ ଦେଖ!' } };
/** The five rounds: three cards (pictures of this park, textures/upvan_cards.webp), the right one, and when the voice has ended in each language. */
const ROUNDS = { swing: [['dog', 'swing', 'icecream'], { en: 6.6, hi: 8.0, mr: 7.4, or: 8.3 }], seesaw: [['seesaw', 'fountain', 'gardener'], { en: 6.2, hi: 6.9, mr: 6.9, or: 6.9 }], fountain: [['slide', 'kite', 'fountain'], { en: 6.6, hi: 8.3, mr: 7.6, or: 8.0 }], dog: [['gardener', 'dog', 'swing'], { en: 6.5, hi: 7.7, mr: 8.7, or: 9.7 }], kite: [['kite', 'slide', 'seesaw'], { en: 6.3, hi: 7.7, mr: 7.5, or: 8.2 }] };
/** After the voice: the cards come up (1.35 s), the child has 4.3 s, then the right one answers by itself and there are 4.5 s to be glad. */
const round = (act) => { const r = ROUNDS[act]; if (!r) return {}; const yours = Object.fromEntries(LANGS.map((l) => [l, Number((r[1][l] + 0.4).toFixed(2))])); return { yours, game: { cards: r[0], right: r[0].indexOf(act), ...Object.fromEntries(LANGS.map((l) => [l, { ask: SAY[l].ask(SAY[l][act]), yes: SAY[l].yes(SAY[l][act]), wrong: SAY[l].wrong }])) } }; };
const LENGTH = STEPS.map(([act, , , was]) => { const { yours } = round(act); return Math.max(was, yours ? Math.ceil((Math.max(...Object.values(yours)) + 1.35 + 4.3 + 4.5) * 10) * 100 : 0); });

const plan = { steps: STEPS.map(([act, word, hindi], i) => ({ act, word, hindi, length: LENGTH[i] / 1000, at: TIMES[act], ...round(act) })) };
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
const stage = {
  id: STAGE,
  _comment: 'A city park in the golden hour after rain, for the picture talk about the park. All that is seen is the lesson\'s own (app/src/builders/upvan.js and its helpers), which also turns the light and puts it back when it ends. WRITTEN BY tools/build/parktalk.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.4, _comment: 'Only for the shine in eyes and on steel: the sky that is seen is the play\'s.' },
  sun: { position: '-7 5 6', color: '#ffd6a0', intensity: 3, _comment: 'Turned by the play.' },
  light: { sky: '#c4d2f2', ground: '#a8a878', intensity: 0.8 },
  shadows: true, shadow: { extent: 7, mapSize: 2048, centre: '0 1 -4', contact: 0 }, start: { position: '0 1.15 0', facing: 0 }, props: [],
};
const play = { id: 'parkPlay', build: STAGE, contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }, steps = [];
if (old.steps.length !== STEPS.length) throw new Error('the lesson has another number of steps');
for (const [i, s] of old.steps.entries()) { for (const lang of LANGS) { await fs.access(path.join(AUDIO_DIR, lang, s.audio)); if (!TIMES[STEPS[i][0]][lang]) throw new Error(`step ${i + 1}: no times for ${lang}`); } if (s.audio !== `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`) throw new Error(`step ${i + 1} would change what is said`); if (LENGTH[i] < STEPS[i][3]) throw new Error(`step ${i + 1} would be shorter than it was`); steps.push({ ...s, duration: LENGTH[i], show: [play.id] }); }
const lesson = {
  ...old, stage: STAGE, music: musicOf('eng-lkg-picture-talk-park'),
  notes:
    'One living city park in the golden hour after rain (app/stages/upvan.json, app/src/builders/upvan.js). Eight things are there from the first second and never stand still. At "What do you see?" nothing is pointed out; at "I see a ..." the child sits close to that thing, the word comes, and the thing does what the voice says at the moment it is said. ' +
    'SWING: a true pendulum under an old banyan bough, the girl stretches and folds her legs. SLIDE: four rungs up, he sits down, and goes faster and faster into the sand. SEESAW: a heavy boy and a light girl; who is low pushes off. FOUNTAIN: the jet climbs, falls and splashes, a small rainbow stands in the spray. ICE CREAM: scoop, cone, the first lick, a white nose. DOG: it sniffs and pulls, the lead hangs in its bow. GARDENER: drops run from her can over the flowers. KITE: the line bows, the tail draws loops. In the last step each is named once more, shines and waves, and the pigeons fly up. After swing, seesaw, fountain, dog and kite the child may find that thing among three pictures of the park; the right card answers by itself. ' +
    'Words, layout and times come from tools/build/parktalk.js and tools/build/parktalk-times.json: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
