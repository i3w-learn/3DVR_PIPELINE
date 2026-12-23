#!/usr/bin/env node
/**
 * Lay the "who says what" lesson out as a guessing game on one plain page.
 *
 *   npm run content:sounds     rewrites app/lessons/eng-nur-bird-animal-sounds.json
 *                              and app/stages/awaazpage.json
 *
 * The sheet asks for: LKG, G.K., "Animal sounds": guess the animal from its
 * sound, then it appears.
 *
 * It was eight birds and animals in the bird garden at once, far off and small
 * among a mango tree, a fence, a pond and a bird table; the one a child looked
 * at said its name. The crow and the owl could hardly be found, and nothing
 * was guessed: every animal stood there in plain sight.
 *
 * Now it is a warm page with nothing on it but three round stands:
 *
 *   - "Hello kids! Every bird and animal has its own voice. Look at one, and
 *     listen.": the crow, the cat and the owl stand on the stands, big and in
 *     their own colours. When the voice has finished each calls in turn: it
 *     comes forward, its sound plays, waves of colour go out from its mouth
 *     and the sound is written over it (CAW CAW, काँव काँव). A child who
 *     looks at one hears it say who it is, as before;
 *   - each question: three animals wait on the stands as soft grey-blue
 *     shapes. The voice asks ("What does the crow say? Find it and see."),
 *     and then the answer's own sound comes out of a horn at the top of the
 *     page, with the sound written beside it. The child looks at a shape. A
 *     wrong one wobbles and stays grey. The right one fills with colour,
 *     rides its stand to the front, grows to half the picture and calls
 *     again, its name over it and its sound beside its mouth; the others go.
 *     Then it says its own sentence ("This is a crow. The crow says caw,
 *     caw."). Nobody chose? The answer shows itself, a few seconds on, so the
 *     answer is always seen.
 *
 * The four lines are the lesson's old ones, word for word, and so are the
 * three animals' own sentences: their recorded voices are kept. The steps
 * are longer than they were, to leave room for the sound, the guess and the
 * answer; none is shorter.
 *
 * Everything that moves is `whosays` (app/src/builders/whosays.js), which
 * plays the plan written here. WHEN a thing happens is worked out from how
 * long each recorded line and each sound lasts, measured here from the
 * files; if they cannot be measured, the lengths written below are used.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { APP_DIR, AUDIO_DIR, LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-bird-animal-sounds';
const STAGE = 'awaazpage';
const LANGUAGES = ['en', 'hi', 'mr', 'or'];
const round = (v) => Number(v.toFixed(3));

/* ---------------------------------------------------------- the colours -- */

/** The one colour of the page: a warm cream. */
const PAGE = '#fff1d6';
/** An animal that has not been found yet: a soft grey-blue shape. */
const SHAPE = '#8399b0';
/** The three stands, left to right: soft teal, soft yellow, soft coral. */
const STANDS = ['#8fd0c5', '#f8d477', '#f5a68d'];
/** The horn: coral outside, warm yellow inside, a cream lip, a teal box at its back. */
const HORN = { out: '#ef6f4d', in: '#ffd166', lip: '#fff6df', box: '#2a9d8f' };
/** The waves of a sound, one after another. */
const WAVES = ['#ef6f4d', '#f5b93a', '#2a9d8f'];
/** A name, and the card its Hindi is on. */
const NAME = { face: '#1f8a7f', side: '#14645c', card: '#fffdf6' };
/** A sound, written. */
const SOUND = { face: '#e8553a', side: '#b53c26', card: '#fffdf6' };

/* ------------------------------------------------------------ the page -- */

/** Where the child's eyes are. Must match the stage's `start`. */
const EYE = [0, 1.25, 0.2];

/** The three stands: how high and how wide, and where each is. */
const STAND = { top: 0.44, radius: 0.5 };
const SEATS = [{ x: -1.3, z: -2.1 }, { x: 0, z: -2.1 }, { x: 1.3, z: -2.1 }];

/** How far each animal is turned from facing the child, so its side is seen as well as its face: the one on the left to the right, the one on the right to the left. */
const YAW = 30;
/** The widest an animal may be drawn, as the child sees it: a little less than the room between two stands. */
const WIDE = 1.1;

/**
 * The horn: where the middle of its bell hangs, how big it is and how it is
 * turned (its mouth to the right, where the sound is written, and a little
 * to the child, so the inside of the bell is seen), and which way the waves
 * of the sound leave it, in degrees up from straight to the right.
 */
const HORN_AT = { at: [-0.92, 2.0, -2.3], size: 1.08, yaw: 62, pitch: -4, waves: 3 };

/** Where the sound is written while it is being listened to: to the right of the horn. The foot of its Hindi card. */
const LISTEN = { say: [0.8, 1.73, -2.3] };

/**
 * The answer comes out: its stand glides to the front (`seat`: where, before
 * it is moved a little to the side so that the animal and its sound together
 * are in the middle of the page), it turns as far to the right as `yaw` (as
 * the child sees it) and grows, at most `grown` times, until it is as high
 * as `top` or as wide as `wide`: half the picture. Those two, and `gap`, are
 * slopes from the child's eyes (metres for each metre away), because what
 * matters is how much of the view a thing fills. Its name is written just
 * over it (at `nameZ`), and its sound (at `sayZ`, `sayGrown` times the size
 * it was by the horn) to the right of the waves from its mouth, which reach
 * `waves` metres; `sayGap` metres are left between them.
 */
const REVEAL = { seat: [-0.3, -1.85], grown: 1.7, top: 0.2, wide: 0.86, yaw: 28, gap: 0.035, nameZ: -1.95, sayZ: -1.9, sayGrown: 0.9, waves: 0.34, sayGap: 0.07 };

/** The first step: how big the three are, how far one comes forward to call and how much it grows, and how far over what is seen of it its sound is written, and how far to either side of the child any of that writing may reach (slopes from the eyes, as above: 0.7 is 35 degrees). */
const HELLO = { grown: 1, forward: 0.3, calls: 0.1, over: 0.035, within: 0.7 };

/**
 * The pace of the game, in seconds: the sound comes `clue` after the voice
 * has finished; a look counts from `gate` after the sound begins (or when a
 * shorter sound ends), so the sound is heard before anything can be found;
 * the answer shows itself `think` after the sound begins (or `afterSound`
 * after a long sound ends). In the first step the next animal calls
 * `between` after the last has finished, a look is answered from `helloGate`
 * into the last call, and `look` is the time left for one look and its
 * answer. An animal's own sentence comes `lead` after its sound begins
 * (SOUND_LEAD_MS in app/src/lesson-sync.js).
 */
const PACE = { clue: 0.4, gate: 1.5, think: 5, afterSound: 1.2, between: 0.65, helloGate: 2.6, look: 7, lead: 2.5, tail: 0.8 };

/** A soft light on the wall behind the stands: x, y, z, how big, how strong. */
const GLOW = [0, 1.55, -3.9, 5.2, 0.75];

/* ------------------------------------------------------------ the cast -- */

/**
 * The cat model's fur is nearly black. Her coat is drawn this much lighter, a
 * silver-grey cat, and the tufts on her cheeks, chest and ears lighter still.
 */
const COAT = { Material_81: [9.5, 9.5, 9.5], Material_105: [9.5, 9.5, 9.5], Material_93: [26, 26, 26] };

/**
 * Each animal. `tall` is how tall it is drawn, in metres (picture-book big:
 * a third of the picture), unless that would make it wider than `wide`.
 * `moves` are the pieces of its own animation: `rest` as it waits, `call` as
 * it makes its sound. `bend` turns bones on from where the animation puts
 * them (degrees of pitch, yaw, roll); `opens` is the same for a jaw, by how
 * loud the sound is. `mouth` is where its mouth is, as a share of its height
 * across from its middle and up from its feet: the waves of its sound begin
 * there (a third number is how far across it is when the sound leaves on its
 * left). `beats` are the seconds of its sound at which it is loudest.
 * `mirror` draws it the other way round; `yaw` is the one way it is always
 * seen, wherever it stands; `shows` is how far it is turned to the right, as
 * the child sees it, once it is the answer (otherwise REVEAL.yaw).
 *
 * The three that are asked for have a name, a sound and a sentence of their
 * own (kept from the lesson as it was, with their recorded voices).
 */
const CAST = {
  crow: {
    // The first half second of its animation, where it stands with its head up and level: the rest of it pecks and preens, its
    // face hidden. Its head is turned to its right there, so it is drawn the other way round and looks to the middle of the page.
    model: 'realcrow', tall: 1, wide: 1.2, mirror: true, shows: 8,
    moves: { rest: { clip: 'root|TakeOff', from: 0.2, to: 0.6, back: true, speed: 0.25 } },
    // The bone its lower beak hangs from, and its neck: it caws with its beak wide and its head thrown forward.
    opens: { CROW__Queue_de_cheval_1_06: [32, 0, 0], CROW__Neck_04: [7, 0, 0] },
    mouth: [0.42, 0.86], beats: [0.1, 0.45, 1.0, 1.55],
    name: { en: 'Crow', hi: 'कौआ' }, says: { en: ['caw', 'caw'], hi: 'काँव काँव' }, sfx: 'crow.mp3',
    say: { hi: 'यह कौआ है। कौआ काँव-काँव करता है।', en: 'This is a crow. The crow says caw, caw.', mr: 'हा कावळा आहे. कावळा काव काव करतो.', or: 'ଏହା ଏକ କୁଆ। କୁଆ କା କା କରେ।' },
  },
  cat: {
    model: 'realcat', tall: 1, tint: COAT,
    moves: { rest: { clip: 'Take 001', from: 0, to: 0.5, back: true, speed: 0.2 } },
    bend: { j_spine_3_04_15: [-6, 0, 0], j_spine_4_05_16: [-6, 0, 0], j_neck_base_06_17: [-30, 0, 0], j_neck_1_07_18: [-30, 0, 0], j_head_08_19: [-30, 0, 0] },
    opens: { j_jaw_09_20: [24, 0, 0] },
    mouth: [0.2, 0.8], beats: [0.1], fades: 1.6,
    name: { en: 'Cat', hi: 'बिल्ली' }, says: { en: ['meow'], hi: 'म्याऊँ' }, sfx: 'cat.mp3',
    say: { hi: 'यह बिल्ली है। बिल्ली म्याऊँ-म्याऊँ करती है।', en: 'This is a cat. The cat says meow.', mr: 'हे मांजर आहे. मांजर म्याव म्याव करतं.', or: 'ଏହା ଏକ ବିଲେଇ। ବିଲେଇ ମିଆଉଁ ମିଆଉଁ କରେ।' },
  },
  owl: {
    // A barn owl with its face turned over its shoulder: it is stood side on, always, so its face is to the child.
    model: 'realowl', tall: 1, yaw: -58,
    mouth: [0.14, 0.8, 0.46], beats: [0.25, 1.25, 2.25, 3.25], fades: 2.2,
    name: { en: 'Owl', hi: 'उल्लू' }, says: { en: ['hoo', 'hoo'], hi: 'हू हू' }, sfx: 'owl.mp3',
    say: { hi: 'यह उल्लू है। उल्लू हू-हू करता है।', en: 'This is an owl. The owl says hoo, hoo.', mr: 'हे घुबड आहे. घुबड घू घू करतं.', or: 'ଏହା ଏକ ପେଚା। ପେଚା ହୁ ହୁ କରେ।' },
  },
  dog: { model: 'realdog', tall: 0.95, moves: { rest: { clip: 'Animation', from: 0, to: 0 } } },
  duck: { model: 'realduck', tall: 0.95, moves: { rest: { clip: 'walk', from: 0, to: 0 } } },
  hen: { model: 'realhen', tall: 0.95, moves: { rest: { clip: 'peck_idle2', from: 6.9, to: 8.5, back: true, speed: 0.5 } } },
  sheep: { model: 'realsheep', tall: 0.95, moves: { rest: { clip: 'Animation', from: 0, to: 0 } } },
  rabbit: { model: 'realrabbit', tall: 0.95, moves: { rest: { clip: 'Rabbit|jackrabbit_idle_03', speed: 0.6 } } },
  pigeon: { model: 'realpigeon2', tall: 0.95, moves: { rest: { clip: 'Animation', from: 0, to: 0 } } },
};

/**
 * The four steps. `who` stands on the three stands, left to right; `answer`
 * is the one asked for. It is never in the middle, where a child's eyes rest
 * by themselves, and it changes sides.
 */
const STEPS = [
  { kind: 'hello', who: ['crow', 'cat', 'owl'], say: { en: 'Hello kids! Every bird and animal has its own voice. Look at one, and listen.', hi: 'नमस्ते बच्चो! हर पक्षी और जानवर की अपनी आवाज़ होती है। किसी को देखो, और सुनो।' } },
  { kind: 'ask', who: ['crow', 'dog', 'duck'], answer: 'crow', say: { en: 'What does the crow say? Find it and see.', hi: 'कौआ कैसे बोलता है? उसे ढूँढ़ो।' } },
  { kind: 'ask', who: ['hen', 'sheep', 'cat'], answer: 'cat', say: { en: 'Now find the cat.', hi: 'अब बिल्ली को ढूँढ़ो।' } },
  { kind: 'ask', who: ['owl', 'rabbit', 'pigeon'], answer: 'owl', say: { en: 'Who says hoo, hoo? Find out!', hi: 'कौन हू-हू करता है? ढूँढ़ो!' } },
];

/* ------------------------------------------------- how long things last -- */

/** The lengths as they were measured on 23 December 2026, in seconds: used when a file cannot be measured here. */
const MEASURED = {
  'sfx/crow.mp3': 2.27, 'sfx/cat.mp3': 1.52, 'sfx/owl.mp3': 4.55,
  'en/s01': 6.56, 'hi/s01': 6.87, 'mr/s01': 8.93, 'or/s01': 8.59,
  'en/s02': 3.63, 'hi/s02': 3.55, 'mr/s02': 4.15, 'or/s02': 3.76,
  'en/s03': 2.22, 'hi/s03': 1.96, 'mr/s03': 2.22, 'or/s03': 2.17,
  'en/s04': 3.21, 'hi/s04': 3.11, 'mr/s04': 3.19, 'or/s04': 3.34,
  'en/crow': 4.21, 'hi/crow': 3.81, 'mr/crow': 4.1, 'or/crow': 3.13,
  'en/cat': 4.02, 'hi/cat': 3.84, 'mr/cat': 4.08, 'or/cat': 3.92,
  'en/owl': 4.6, 'hi/owl': 3.37, 'mr/owl': 2.87, 'or/owl': 3.32,
};

function seconds(file, key) {
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { stdio: ['ignore', 'pipe', 'ignore'] });
    const long = Number(String(out).trim());
    if (long > 0) return round(long);
  } catch { /* not measured: the length written above is used */ }
  if (!MEASURED[key]) throw new Error(`${file} could not be measured and no length is written for it`);
  return MEASURED[key];
}
const sound = (name) => seconds(path.join(APP_DIR, 'assets', 'sfx', name), `sfx/${name}`);
const spoken = (clip, key) => Object.fromEntries(LANGUAGES.map((lang) => [lang, seconds(path.join(AUDIO_DIR, lang, `${LESSON}-${clip}.mp3`), `${lang}/${key}`)]));
const longest = (lengths) => Math.max(...Object.values(lengths));

/* ------------------------------------------------------------ the words -- */

const font = await loadFont();
/** Metres wide for each metre of height. */
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

/**
 * A word in solid letters with its Hindi on a card under it, as the two (or
 * three) things the lesson stands there. Each has `dx dy`: how far it is from
 * the middle of the foot of the card, which is the point the game puts
 * somewhere. `words` side by side make one line ("caw caw").
 */
function written(key, words, hindi, { letter, card, gap, colours }, where) {
  const space = 0.42 * letter;
  const widths = words.map((text) => wide(text) * letter);
  const all = widths.reduce((sum, w) => sum + w, 0) + space * (words.length - 1);
  let left = -all / 2;
  const things = [], parts = [];
  words.forEach((text, i) => {
    const id = words.length > 1 ? `${key}${i + 1}` : key;
    const dx = round(left + widths[i] / 2), dy = round(card + gap);
    left += widths[i] + space;
    things.push({
      id, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: letter, depth: round(letter * 0.3), drop: 0, float: false, shadow: false, color: colours.face, side: colours.side, spacing: SPACING },
      position: at(where[0] + dx, where[1] + dy, where[2]),
    });
    parts.push({ id, dx, dy });
  });
  things.push({
    id: `${key}Hindi`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: card, card: colours.card },
    position: at(...where),
  });
  parts.push({ id: `${key}Hindi`, dx: 0, dy: 0 });
  return { things, parts, size: [round(all), round(card + gap + letter)] };
}

/* ----------------------------------------------------------- lay it out -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const objects = [];
const plan = {
  eye: EYE, shape: SHAPE, yaw: YAW, wide: WIDE,
  stand: { ...STAND, colours: STANDS }, seats: SEATS,
  horn: { ...HORN_AT, colours: HORN }, waves: WAVES, glow: GLOW,
  listen: LISTEN, reveal: REVEAL, hello: HELLO, pace: PACE,
  cast: {}, words: {}, sizes: {}, steps: [],
};

// Each animal stands, to begin with, on the stand of the first step it is in.
for (const [id, one] of Object.entries(CAST)) {
  const size = library[one.model];
  if (!size) throw new Error(`${one.model} is not in the library`);
  const first = STEPS.find((step) => step.who.includes(id));
  if (!first) throw new Error(`${id} is in no step`);
  const seat = SEATS[first.who.indexOf(id)];
  const grown = round(one.tall / size.height);
  const own = one.say ? { name: one.name, sound: one.sfx, script: one.say, audio: `${LESSON}-${id}.mp3` } : {};
  objects.push({
    id, model: one.model, ...own,
    position: at(seat.x, STAND.top, seat.z),
    rotation: `0 ${one.yaw ?? [YAW, YAW / 2, -YAW][first.who.indexOf(id)]} 0`,
    scale: at(grown, grown, grown),
    contact: false,
  });
  plan.cast[id] = {
    tall: one.tall, ...(one.wide ? { wide: one.wide } : {}),
    ...(one.moves ? { moves: one.moves } : {}), ...(one.bend ? { bend: one.bend } : {}), ...(one.opens ? { opens: one.opens } : {}),
    ...(one.tint ? { tint: one.tint } : {}), ...(one.shift ? { shift: one.shift } : {}), ...(one.yaw !== undefined ? { yaw: one.yaw } : {}), ...(one.mirror ? { mirror: true } : {}), ...(one.shows !== undefined ? { shows: one.shows } : {}),
    ...(one.say ? { mouth: one.mouth, beats: one.beats, ...(one.fades ? { fades: one.fades } : {}), sound: sound(one.sfx), line: spoken(id, id) } : {}),
  };
}

// The words of each animal that is asked for: its name, and its sound.
const wordsOf = {};
for (const [id, one] of Object.entries(CAST)) {
  if (!one.say) continue;
  const name = written(`${id}Name`, [one.name.en.toUpperCase()], one.name.hi, { letter: 0.22, card: 0.19, gap: 0.05, colours: NAME }, LISTEN.say);
  const says = written(`${id}Says`, one.says.en.map((word) => word.toUpperCase()), one.says.hi, { letter: 0.17, card: 0.18, gap: 0.045, colours: SOUND }, LISTEN.say);
  objects.push(...name.things, ...says.things);
  plan.words[id] = { name: name.parts, say: says.parts };
  plan.sizes[id] = { name: name.size, say: says.size };
  wordsOf[id] = { name: name.things.map((thing) => thing.id), say: says.things.map((thing) => thing.id) };
}

const { steps, add: step } = stepsFor(LESSON, tables, old);
STEPS.forEach((one, i) => {
  const voice = spoken(`s${String(i + 1).padStart(2, '0')}`, `s${String(i + 1).padStart(2, '0')}`);
  let length, show;
  if (one.kind === 'hello') {
    // The voice, then each of the three in turn, then time to look at one and hear it answer.
    const calls = one.who.slice(0, -1).reduce((sum, id) => sum + plan.cast[id].sound + PACE.between, 0);
    const last = plan.cast[one.who[one.who.length - 1]].sound;
    length = longest(voice) + PACE.clue + calls + Math.max(last + PACE.tail, Math.min(last, PACE.helloGate) + PACE.look);
    show = [...one.who, ...one.who.flatMap((id) => wordsOf[id].say)];
  } else {
    // The voice, the sound, time to choose, and then the answer's sound and its own sentence.
    const answer = plan.cast[one.answer];
    length = longest(voice) + PACE.clue + Math.max(answer.sound + PACE.afterSound, PACE.think) + PACE.lead + longest(answer.line) + PACE.tail;
    show = [...one.who, ...wordsOf[one.answer].say, ...wordsOf[one.answer].name];
  }
  plan.steps.push({ kind: one.kind, who: one.who, ...(one.answer ? { answer: one.answer } : {}), voice });
  step(one.say, Math.ceil(length * 2) * 500, { show });
});

const stage = {
  id: STAGE,
  _comment:
    'The page the "who says what" game is played on (tools/build/sounds.js): one warm cream all round, overhead and underfoot, with a soft light on the wall and three round stands, teal, yellow and coral, in a row in front of the child. ' +
    'The horn the sounds come out of, the waves of a sound and the whole game are `whosays` (app/src/builders/whosays.js), which plays the `plan` written here; the lesson stands the animals and the words. ' +
    'It was the bird garden: a mango tree, a fence, a pond and a bird table, with eight animals far off among them. Written by tools/build/sounds.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.8 },
  sun: { position: '-4 9 8', color: '#fff3df', intensity: 2, _comment: 'To the left of the child and behind them: the side of each animal the child sees is in the light, and its shadow falls back and to the right.' },
  light: { sky: '#fffaf0', ground: '#ffe3bd', intensity: 0.5 },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: '0 0 -2', contact: 0.26, contactLift: 0.012, _comment: 'Everything stands within three metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(...EYE), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#9a6a3a', strength: 0.3 } },
    { id: 'whosays', build: 'whosays', position: '0 0 0', contact: false, params: { plan: JSON.stringify(plan) } },
  ],
};

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'A guessing game of sounds on one plain page with three round stands. Hello: the crow, the cat and the owl stand there in colour and call in turn, each sound written over it. ' +
    'Each question: three animals wait as soft grey-blue shapes; the voice asks, the answer\'s sound comes out of a horn with the sound written beside it, and the child looks at a shape (the teacher touches it). ' +
    'A wrong one wobbles; the right one fills with colour, comes to the front, grows and calls again, its name over it, and then says its own sentence. Nobody chose: the answer shows itself before the step ends. ' +
    'The animals and words are this file\'s objects; `whosays` (app/src/builders/whosays.js) moves them and plays the plan in app/stages/awaazpage.json. The template is `identify` only because it stands things and shows them step by step: the looking and choosing is `whosays`, and a choice is told as it always was (`explore-chose`), so the animal answers with its sound and its sentence. ' +
    'Written by `npm run content:sounds` (tools/build/sounds.js): change it there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration / 1000).join(', ')} s)`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
