#!/usr/bin/env node
/**
 * Lay "Counting back to zero" out as one morning on a beach, and write its place.
 *
 *   node tools/build/countdown.js     writes app/stages/sagartat.json and app/lessons/math-lkg-countdown-zero.json
 *
 * Two children have built a rocket. The numbers stand on a beam before the child, 0 to 10, and THE LAMP THAT IS LIT IS THE NUMBER JUST SAID: always, in
 * each language, after a touch, after Back (app/src/builders/sagartat-ginti.js; proven by tools/test/countdown-lit.test.js).
 *
 *   1  the rocket is ready                    7  ZERO: fire, white cloud, up over the sea
 *   2  one to ten, the light goes right       8  the empty stand: zero rockets
 *   3  the arrow turns round                  9  three mangoes in a basket
 *   4  ten nine eight                         10 two, one, zero: the basket is empty
 *   5  seven six five four                    11 two birds, one, zero: the nest is empty
 *   6  three two one                          12 the lights run back once more
 *
 * When each word is spoken stands in tools/build/countdown-times.json. What is said and its recordings are read out of the lesson as it stands and written
 * back unchanged (checked below). No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-countdown-zero', STAGE = 'sagartat', LANGS = ['en', 'hi', 'mr', 'or'];
const SAYS = ['Hello kids! The rocket is ready to fly.', 'One, two, three, four, five, six, seven, eight, nine, ten!', 'Let us count back from ten!', 'Ten. Nine. Eight.', 'Seven. Six. Five. Four.', 'Three. Two. One.', 'Zero! Blast off! Up goes the rocket!', 'Where is the rocket? It has gone up into the sky. Now there are zero rockets here. Zero means nothing.', 'Here is a basket with three mangoes. One, two, three.', 'Let us take them out. Two. One. Zero! The basket is empty.', 'Two birds sit in the nest. One flies away. The other flies away. Zero birds! The nest is empty.', 'Well done, kids! We counted back from ten to zero. Zero means nothing!'];
const LEAST = [6, 8.5, 5.5, 5.5, 6, 6.5, 12, 11, 9, 10, 10, 10];
const TIMES = JSON.parse(await fs.readFile(new URL('./countdown-times.json', import.meta.url), 'utf8')), at = (n) => TIMES[`s${String(n).padStart(2, '0')}`];
const run = promisify(execFile), CLIPS = await Promise.all(SAYS.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`)]).then(({ stdout }) => Math.round(Number(stdout) * 100) / 100)))));
/** `day`: how far the morning is as the step begins and ends (0 before the sun, 0.5 its first light, 1 clear morning). `tells`: from when it is the child's turn. */
const STEPS = [
  { act: 'hello', day: [0.10, 0.12], length: 7.9 }, { act: 'up', day: [0.12, 0.16] }, { act: 'turn', day: [0.16, 0.18] }, { act: 'ten', day: [0.18, 0.22], tells: 2.9 }, { act: 'seven', day: [0.22, 0.27], tells: 3.6 }, { act: 'three', day: [0.27, 0.30] },
  { act: 'zero', day: [0.30, 0.60], length: 14 }, { act: 'nothing', day: [0.60, 0.70], tells: 6.4 }, { act: 'basket', day: [0.82, 0.86] }, { act: 'takeout', day: [0.86, 0.90], tells: 6.0 }, { act: 'birds', day: [0.90, 0.94], tells: 7.0 }, { act: 'bye', day: [0.96, 1.0] },
];
/** The questions, in few and easy words, written and not spoken. `show`: what the three cards show; numbers alone, or so many of a thing. */
const AGAIN = { en: 'Hmm, look once more!', hi: 'अरे, फिर से देखो!', mr: 'अरे, पुन्हा बघ!', or: 'ଆରେ, ଆଉଥରେ ଦେଖ!' };
const NEXT = { en: 'Which comes next?', hi: 'अब कौन सा अंक आएगा?', mr: 'आता कोणता अंक येईल?', or: 'ଏବେ କେଉଁ ଅଙ୍କ ଆସିବ?' };
const NAME = { en: ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'], hi: ['शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'], mr: ['शून्य', 'एक', 'दोन', 'तीन', 'चार', 'पाच', 'सहा', 'सात', 'आठ', 'नऊ', 'दहा'], or: ['ଶୂନ', 'ଏକ', 'ଦୁଇ', 'ତିନି', 'ଚାରି', 'ପାଞ୍ଚ', 'ଛଅ', 'ସାତ', 'ଆଠ', 'ନଅ', 'ଦଶ'] }, YES = { en: 'Yes!', hi: 'हाँ!', mr: 'हो!', or: 'ହଁ!' };
const ASK = {
  ten: { cards: [7, 9, 10], right: 0, ask: NEXT }, seven: { cards: [5, 3, 8], right: 1, ask: NEXT },
  nothing: { cards: [1, 0, 3], right: 1, ask: { en: 'How many rockets are here now?', hi: 'अब यहाँ कितने रॉकेट हैं?', mr: 'आता इथे किती रॉकेट आहेत?', or: 'ଏବେ ଏଠାରେ କେତୋଟି ରକେଟ୍ ଅଛି?' } },
  takeout: { cards: [2, 3, 0], right: 2, ask: { en: 'How many mangoes are in the basket?', hi: 'टोकरी में कितने आम हैं?', mr: 'टोपलीत किती आंबे आहेत?', or: 'ଟୋକେଇରେ କେତୋଟି ଆମ୍ବ ଅଛି?' } },
  birds: { cards: [0, 1, 2], right: 0, ask: { en: 'How many birds are in the nest?', hi: 'घोंसले में कितनी चिड़ियाँ हैं?', mr: 'घरट्यात किती पक्षी आहेत?', or: 'ବସାରେ କେତୋଟି ଚଢ଼େଇ ଅଛନ୍ତି?' } },
};
const game = (act) => { const q = ASK[act]; if (!q) return {}; return { game: { cards: q.cards, right: q.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: q.ask[l], yes: `${YES[l]} ${NAME[l][q.cards[q.right]]}!`, wrong: AGAIN[l], names: NAME[l] }])) } }; };
const yours = (i, tells) => Object.fromEntries(LANGS.map((l, q) => [l, Math.round(Math.max(CLIPS[i][q] + 0.35, tells) * 100) / 100])), asks = (i, tells) => Math.ceil((Math.max(...Object.values(yours(i, tells))) + 1.35 + 6.4 + 3.4) * 10) / 10;
/** The numbers said in a step, in order: [number, its second in each language]. */
const count = (t) => Object.entries(t).filter(([w]) => /^n\d+$/.test(w)).map(([w, s]) => [Number(w.slice(1)), s]).sort((a, b) => a[1].en - b[1].en);
const plan = { steps: STEPS.map(({ tells, ...s }, i) => ({ number: i + 1, ...s, ...game(s.act), ...(tells && { yours: yours(i, tells) }), length: Math.max(s.length ?? 0, LEAST[i], Math.max(...CLIPS[i]) + 1, tells ? asks(i, tells) : 0), at: at(i + 1), count: count(at(i + 1)) })) };

const stage = {
  id: STAGE,
  _comment: 'A beach before sunrise, for "Counting back to zero". Sky, sea, sand, rocket and everybody in it are the play\'s own (app/src/builders/sagartat.js and its helpers), because the morning grows light in it; the play also turns these lights and puts them back when it ends. WRITTEN BY tools/build/countdown.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.3, _comment: 'Never seen: the play puts its own sky before it.' },
  sun: { position: '-3 6 3', color: '#ffdcc0', intensity: 0.8, _comment: 'Turned by the play.' }, light: { sky: '#8fa4d0', ground: '#5a4a48', intensity: 1.0 }, fog: { color: '#6f7690', near: 400, far: 4000 },
  shadows: true, shadow: { extent: 4.6, mapSize: 2048, centre: '0.2 0.5 -2.7', contact: 0 }, start: { position: '0 1.12 0', facing: 0 }, props: [],
};
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== SAYS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${SAYS.length} here`);
const play = { id: 'countdownPlay', build: 'sagartat', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (was.script.en !== SAYS[i]) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${SAYS[i]}"`); return { duration: Math.round(plan.steps[i].length * 1000), script: was.script, audio: was.audio, show: [play.id] }; });
const lesson = { id: LESSON, template: 'identify', stage: STAGE, music: musicOf('math-lkg-countdown-zero'), notes: 'Counting up to ten, back from ten, and zero, on a beach at dawn. Tara and her little brother Chintu have built a rocket of copper, painted wood and polished metal. Eleven lamps on a beam, 0 to 10, stand before the child, and the lamp that is lit is always the number just said. One to ten: the light and a green arrow go right. "Let us count back": the arrow turns round and is orange. Ten to one: the light goes left, and the rocket answers each number with one more sign of life. Zero: soft fire, a rolling white cloud, a slow heavy lift, up and away over the sea, while the children hold their ears far off behind a wall of sand. Then the empty stand, an empty basket, an empty nest: zero means nothing. After five of the lines a card with a number paints a star on the stand. The place is app/stages/sagartat.json, the play app/src/builders/sagartat.js, the times tools/build/countdown-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/countdown.js: change them there.', objects: [play], steps };
for (const [i, s] of steps.entries()) if (s.duration < LEAST[i] * 1000) throw new Error(`step ${i + 1} would be shorter than it was`);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.map((s) => s.duration).join(' ')}`);
