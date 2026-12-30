#!/usr/bin/env node
/**
 * The Greedy Dog (लालची कुत्ता), told on one plain page with one small set.
 *
 *   node tools/build/storydog.js    rewrites app/stages/naalapul.json
 *                                   and app/lessons/eng-lkg-story-greedy-dog.json
 *
 * ## The one picture
 *
 * A dog on a bridge looks down and sees "another dog with another bone" in
 * the water: his own picture. He barks at it, his bone falls in with a
 * splash, and now there is no bone at all. Everything else in the lesson is
 * there to lead up to that picture or away from it.
 *
 * So the page holds nothing but what the story names: a warm cream page, and
 * on it a slice of the world seen from the side (app/src/builders/
 * greedydog.js): a low wooden bridge over bright blue water, a green bank at
 * each end, and on the far bank the dog's own house, which is where he is
 * going. The dog is a big toy dog, drawn far over life size; the water line
 * is at the child's eye, so the dog is just above it and his picture just
 * below, and the two look at each other across it.
 *
 * It was a village with a stream, a tree, houses and hills, seen from above
 * and far off: the dog was a small pale thing on a plank and his picture in
 * the water a grey smudge beside it.
 *
 * ## What the child sees, line by line
 *
 *   1 "Hello kids! … The Greedy Dog."      he trots up on the bank, turns to the
 *                                          child and wags; the story's name
 *   2 "There was a dog. … very hungry.     he hangs his ears, then goes sniffing
 *      He looked here and there…"          one way and the other
 *   3 "…he found a big bone! He picked     a bone stands in the tall grass; he
 *      it up… He was very happy."          sees it, takes it, shows it, jumps
 *   4 "…at home. So he walked over a       he sets off, the child going along
 *      little bridge…"                     with him; at the foot of the bridge
 *                                          he looks across at his house, then
 *                                          trots onto the bridge, tail high
 *   5 "…he looked down into the water.     his nose goes down; under the water
 *      He saw another dog, with a bone!"   line a dog with a bone looks up
 *   6 "That bone looked bigger! … I want   the bone in the water swells; a cloud
 *      that bone too!"                     over his head with two bones in it
 *   7 "He opened his mouth to bark. Woof!  his mouth opens, he barks twice, the
 *      Woof! Splash! His bone fell…"       bone drops, drops fly, rings run
 *                                          along the water, the picture breaks
 *   8 "The bone went down, down, down.     the bone sinks to the bed; the
 *      There was no other dog. … only his  water settles; the dog in the water
 *      own reflection…"                    has no bone, and does all he does
 *   9 "Now he had no bone at all. … very   he lifts an empty mouth, droops, and
 *      sad. He walked home slowly."        walks slowly off the bridge
 *  10 "Do not be greedy. …"                he stands by his house, head low,
 *                                          the child gone along to him; the
 *                                          water beside him is still and empty
 *
 * ## The dog
 *
 * A dog's part is a path in seconds of its step (app/src/behaviours/
 * perform.js), and what he does with his head, ears, tail and mouth is
 * written beside it for `toydog`, in the same seconds. A step starts its
 * seconds at 0, so he is one object a step. His picture in the water is part
 * of him (`mirror`): it cannot fall out of step with him.
 *
 * ## The words
 *
 * The ten lines are as they were recorded, word for word: no line is new and
 * no clip changes. Each step has one word, in solid letters with its Hindi
 * under it in the same ink, over the middle of the picture.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { tidy } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-greedy-dog';
const STAGE = 'naalapul';

const round = (v) => Math.round(v * 1000) / 1000;
const RAD = Math.PI / 180;
const TINY = 0.0001;
const HOLD = 40; // seconds a still part lasts: longer than any step

/* ------------------------------------------------------------ the place -- */

/** The one colour of the page, all round. */
const PAGE = '#fff1d4';
/** How high the child's eyes are. */
const EYE = 1.25;

/** The line the dog walks along, across the child's view, and half of how far the set goes back from it. */
const Z = -2.3;
const DEEP = 0.5;
/** The water: half of how wide it is, and how high its top stands. A little under the child's eyes. */
const WATER = { half: 1.25, top: 1.05 };
/** The banks: how high, and how far out each goes. The left one is the meadow where the story begins. */
const BANK = { top: 1.095, left: -3.9, right: 3.6 };
/** The bridge: half of how long, how high its ends, how much higher its middle, how wide. */
const BRIDGE = { half: 1.5, ends: 1.11, rise: 0.1, width: 0.7 };
/** His house, on the far bank. */
const HOME = { x: 2.8, size: 0.66 };
/** The tall grass the bone stands in, at the far end of the meadow. */
const TUFT = -3.52;

/** How high the ground is under the dog at `x`: the bank, or the arch of the bridge. */
const groundAt = (x) => (Math.abs(x) < BRIDGE.half ? BRIDGE.ends + BRIDGE.rise * (1 - (x / BRIDGE.half) ** 2) : BANK.top);

/** Where the child stands for the meadow (the first three steps); for the rest they stand before the bridge. */
const MEADOW = -2.5;
const STAND_IN_MEADOW = at(MEADOW, 0, 0);
/** And for the last line they stand before his house, so the sad dog is in the middle of the picture. */
const BY_HOME = 1.15;
const STAND_BY_HOME = at(BY_HOME, 0, 0);

/* -------------------------------------------------------------- the dog -- */

/** The dog (`toydog`): how tall he stands, to the top of his head. */
const DOG = { size: 1.15 };

/** A part for `toydog`, written down: [[second, value], …] as "second value, second value". */
const score = (list) => list.map(([t, v]) => `${round(t)} ${round(v)}`).join(', ');

/** A place he stands at: on the ground at `x`, turned `yaw` (90: to the child's right; 0: to the child; -90: to the left). */
const stay = (t, x, yaw, more = {}) => ({ t, at: [x, groundAt(x), Z], yaw, stop: true, ...more });
/** The places between, on a walk from `x0` (second `t0`) to `x1` (second `t1`): close enough together to follow the arch. */
const between = (t0, x0, t1, x1, yaw) => {
  const n = Math.max(1, Math.round(Math.abs(x1 - x0) / 0.3));
  return Array.from({ length: n - 1 }, (_, i) => {
    const k = (i + 1) / n;
    const x = x0 + (x1 - x0) * k;
    return { t: t0 + (t1 - t0) * k, at: [x, groundAt(x), Z], yaw };
  });
};
const walk = (t0, x0, t1, x1, yaw) => [stay(t0, x0, yaw), ...between(t0, x0, t1, x1, yaw), stay(t1, x1, yaw)];

/**
 * The dog for one step. `way` is where he is and how he is turned, `does`
 * what he does with himself the while (each a list of [second, value]).
 */
function dog(id, way, does, more = {}) {
  const params = { size: DOG.size, seed: more.seed ?? 1 };
  for (const [name, list] of Object.entries(does)) params[name] = Array.isArray(list) ? score(list) : list;
  const path = [...way];
  if (path[path.length - 1].t < HOLD) path.push({ ...path[path.length - 1], t: HOLD });
  return {
    id, build: 'toydog', contact: false,
    params,
    position: at(...way[0].at),
    rotation: `0 ${way[0].yaw} 0`,
    perform: tidy({ path, exact: true, ...(more.calls !== undefined ? { calls: more.calls } : {}) }),
    ...(more.sound ? { sound: more.sound } : {}),
  };
}

/** His head turned `deg` towards the child while he stands side on, facing `yaw`. */
const toChild = (yaw, deg) => (yaw > 0 ? -deg : deg);

/**
 * Where his mouth is (the middle of the bone in it), standing at `x` turned
 * `yaw`, with his nose down `nod`, his head turned `look` and his chest bowed
 * `bow`. The same sums as `toydog` does (app/src/builders/greedydog.js).
 */
function mouthAt(x, yaw, { nod = 0, look = 0, bow = 0 } = {}) {
  const s = DOG.size / 1.2;
  const HIP = 0.46, HIND = -0.27;
  const a = bow * 0.27, n = nod * RAD, l = look * RAD, w = yaw * RAD;
  // His mouth from where his head turns: nose down, then head turned, then bowed with his chest.
  const y1 = -0.015 * Math.cos(n) - 0.33 * Math.sin(n), z1 = -0.015 * Math.sin(n) + 0.33 * Math.cos(n);
  const x2 = z1 * Math.sin(l), z2 = z1 * Math.cos(l);
  const y3 = y1 * Math.cos(a) - z2 * Math.sin(a), z3 = y1 * Math.sin(a) + z2 * Math.cos(a);
  // Where his head turns, once his chest has bowed about his hips.
  const ry = 0.86 - HIP, rz = 0.4 - HIND;
  const hy = HIP + ry * Math.cos(a) - rz * Math.sin(a), hz = HIND + ry * Math.sin(a) + rz * Math.cos(a);
  const lx = x2 * s, ly = (hy + y3) * s, lz = (hz + z3) * s;
  return [round(x + lx * Math.cos(w) + lz * Math.sin(w)), round(groundAt(x) + ly), round(Z - lx * Math.sin(w) + lz * Math.cos(w))];
}

/* ------------------------------------------------------------- the bone -- */

const BONE = { size: 0.537 };

/** The bone out of his mouth, with its path: lying, falling, sinking. */
function bone(id, way, more = {}) {
  const path = [...way];
  if (path[path.length - 1].t < HOLD) path.push({ ...path[path.length - 1], t: HOLD });
  return {
    id, build: 'toybone', contact: false,
    params: { size: BONE.size, ...(more.mirror ? { mirror: true } : {}) },
    position: at(...way[0].at),
    perform: tidy({ path: path.map((p) => ({ yaw: 0, ...p })), exact: true }),
  };
}

/* ------------------------------------------------------------ the water -- */

const water = (id, more = {}) => ({
  id, build: 'dogwater', contact: false, castShadow: false,
  params: { wide: WATER.half, front: DEEP, back: -DEEP, height: WATER.top, ...more },
  position: at(0, 0, Z),
});

/* ------------------------------------------------------------ the words -- */

const font = await loadFont();
const tables = await loadTables();

/** One ink for every word, in both languages. */
const INK = '#263c86';
/**
 * Where a step's word stands: over the middle of the picture, its Hindi under it, clear of it. The letters are thin:
 * they are seen from below, and thick ones fill the gaps between them with their own dark undersides.
 */
const WORD = { y: 2.91, hindi: 2.51, z: Z - 0.25, most: 0.25, widest: 2.1, deep: 0.025, small: 0.35 };

/**
 * A step's word: solid letters and, under them, its Hindi written straight on
 * the page in the same ink. `x` is the middle; `from` the second it is first
 * written (0: it is there as the step opens).
 */
function word(key, text, hindi, { x = 0, from = 0, widest = WORD.widest } = {}) {
  const parts = text.split(' ');
  const wide = (one) => 1 / letterHeight(font, one, Infinity, 1);
  const GAP = 0.42;
  const perMetre = parts.reduce((sum, one) => sum + wide(one), 0) + GAP * (parts.length - 1);
  const height = Math.min(WORD.most, Math.floor((widest / perMetre) * 100) / 100);
  const comes = (spot) => {
    const still = { at: spot, yaw: 0, stop: true };
    return tidy({
      path: from > 0
        ? [{ t: 0, ...still, size: TINY }, { t: from, ...still, size: TINY }, { t: from + 0.18, ...still, size: 1.12 }, { t: from + 0.32, ...still, size: 1 }, { t: HOLD, ...still, size: 1 }]
        : [{ t: 0, ...still, size: 1 }, { t: HOLD, ...still, size: 1 }],
      exact: true,
    });
  };
  let left = x - (perMetre * height) / 2;
  const made = parts.map((one, i) => {
    const width = wide(one) * height;
    const spot = [round(left + width / 2), WORD.y, WORD.z];
    left += width + GAP * height;
    return {
      id: parts.length > 1 ? `word${key}${i + 1}` : `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: one, height, depth: WORD.deep, drop: 0, color: INK, float: false, shadow: false, spacing: 0.07 },
      position: at(...spot),
      perform: comes(spot),
    };
  });
  const under = [round(x), WORD.hindi, WORD.z];
  made.push({
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: WORD.small, bare: true, ink: INK },
    position: at(...under),
    perform: comes(under),
  });
  return made;
}

/* ---------------------------------------------------------------- steps -- */

const SAY = {
  hello: { en: 'Hello kids! Let us hear a story. It is called The Greedy Dog.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है लालची कुत्ता।' },
  hungry: { en: 'There was a dog. He was very hungry. He looked here and there for food.', hi: 'एक कुत्ता था। उसे बहुत भूख लगी थी। वह खाना ढूँढ़ते हुए इधर-उधर घूमा।' },
  bone: { en: 'At last, he found a big bone! He picked it up in his mouth. He was very happy.', hi: 'आख़िर में उसे एक बड़ी हड्डी मिली! उसने उसे मुँह में उठा लिया। वह बहुत खुश हुआ।' },
  bridge: { en: 'He wanted to eat it alone, at home. So he walked over a little bridge, across the stream.', hi: 'वह उसे अकेले, घर पर खाना चाहता था। इसलिए वह नदी के ऊपर एक छोटे पुल पर चल पड़ा।' },
  water: { en: 'On the bridge, he looked down into the water. He saw another dog, with a bone in his mouth!', hi: 'पुल पर उसने नीचे पानी में देखा। उसे एक और कुत्ता दिखा, जिसके मुँह में भी हड्डी थी!' },
  greedy: { en: 'That bone looked bigger! The greedy dog thought, I want that bone too!', hi: 'वह हड्डी और बड़ी लग रही थी! लालची कुत्ते ने सोचा, मुझे वह हड्डी भी चाहिए!' },
  bark: { en: 'He opened his mouth to bark. Woof! Woof! Splash! His bone fell into the water!', hi: 'उसने भौंकने के लिए मुँह खोला। भौं! भौं! छपाक! उसकी हड्डी पानी में गिर गई!' },
  gone: { en: 'The bone went down, down, down. There was no other dog. It was only his own reflection in the water!', hi: 'हड्डी नीचे, नीचे, नीचे चली गई। वहाँ कोई और कुत्ता नहीं था। वह तो पानी में उसकी अपनी परछाईं थी!' },
  sad: { en: 'Now he had no bone at all. The greedy dog was very sad. He walked home slowly.', hi: 'अब उसके पास कोई हड्डी नहीं बची। लालची कुत्ता बहुत उदास हो गया। वह धीरे-धीरे घर चला गया।' },
  moral: { en: 'Do not be greedy. Be happy with what you have.', hi: 'लालच मत करो। जो तुम्हारे पास है, उसी में खुश रहो।' },
};
/** No step is shorter than it was: the clips are as they were. */
const LENGTH = { hello: 8500, hungry: 10500, bone: 10000, bridge: 13000, water: 10000, greedy: 9500, bark: 10000, gone: 12000, sad: 11000, moral: 9000 };

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const objects = [];
const put = (...made) => { objects.push(...made); return made.map((one) => one.id); };
const { steps, add: step } = stepsFor(LESSON, tables, old);

/** The still water, for every step in which nothing falls into it. */
const [STILL] = put(water('waterStill'));

/* The places of the story. */
/** Where he stands in the meadow, and where he takes the bone. */
const HERE = MEADOW;
const AT_BONE = -2.86;
/** Where he stops on the bridge: a little past its middle, so his head is over the middle of the water. */
const ON_BRIDGE = -0.12;
/** How far he has come as the sad step ends (any further and the edge of a headset's lens cuts his face), and where he stops by his house. */
const NEAR_HOME = 1.0;
const AT_HOME = 1.46;
/** How he holds his head looking down into the water. */
const DOWN = { nod: 46, look: toChild(90, 54), gaze: 28 };

/**
 * How he stands to look at the child: his body turned a little away, his head
 * turned back to them and his nose down a little, as the child's eyes are
 * lower than his. `side` is 1 when his body is turned to the child's right.
 */
const FACE = { yaw: 38, look: -30, nod: 17 };
const faces = (side = 1) => ({ yaw: side * FACE.yaw, look: -side * Math.abs(FACE.look), nod: FACE.nod });

/* 1. Hello: he trots up, turns to the child and wags; the story's name over him. */
{
  const f = faces(1);
  const way = [...walk(0, HERE - 0.5, 1.0, HERE, 90), stay(1.5, HERE, f.yaw), stay(2.4, HERE, f.yaw, { arc: 0.06 }), stay(2.7, HERE, f.yaw), stay(2.95, HERE, f.yaw, { arc: 0.05 }), stay(3.2, HERE, f.yaw)];
  const hello = dog('dog1', way, {
    walk: [[0, 1], [0.9, 1], [1.2, 0]],
    nod: [[0, -4], [1.0, -2], [1.5, f.nod], [5.6, f.nod], [6.2, f.nod + 8], [7.4, f.nod]],
    look: [[0, toChild(90, 14)], [1.0, toChild(90, 14)], [1.5, f.look]],
    tilt: [[4.6, 0], [5.2, 13], [6.6, 13], [7.2, 0]],
    jaw: [[1.3, 0], [1.7, 15], [4.4, 15], [4.8, 4], [6.8, 4], [7.2, 15]],
    ears: [[0, 0.2], [1.6, 0.7], [4.6, 0.3]],
    tail: [[0, 50]],
    wag: [[0, 0.6], [1.4, 1]],
    brow: [[0, 0.2]],
  });
  step(SAY.hello, LENGTH.hello, { show: [...put(...word('Title', 'GREEDY DOG', 'लालची कुत्ता', { x: MEADOW - 0.15 })), ...put(hello), STILL], stand: STAND_IN_MEADOW });
}

/* 2. Hungry: his ears and tail go down; then he goes sniffing one way, and the other, and finds nothing. */
{
  const f = faces(1), g = faces(-1);
  const RIGHT = HERE + 0.6, LEFT = HERE - 0.1;
  const way = [
    stay(0, HERE, f.yaw), stay(3.0, HERE, f.yaw), stay(3.5, HERE, 90),
    ...walk(3.6, HERE, 5.0, RIGHT, 90).slice(1), stay(5.6, RIGHT, 90), stay(5.9, RIGHT, 0), stay(6.2, RIGHT, -90),
    ...walk(6.3, RIGHT, 8.2, LEFT, -90).slice(1), stay(8.8, LEFT, -90), stay(9.4, LEFT, g.yaw),
  ];
  const hungry = dog('dog2', way, {
    walk: [[3.5, 0], [3.8, 0.9], [4.8, 0.9], [5.1, 0], [6.2, 0], [6.5, 0.9], [8.0, 0.9], [8.3, 0]],
    nod: [[0, f.nod], [1.5, f.nod], [2.1, 30], [3.0, 28], [3.7, 58], [4.9, 60], [5.3, 8], [6.0, 6], [6.5, 58], [8.0, 60], [8.5, 8], [9.4, g.nod + 6]],
    look: [[0, f.look], [3.0, f.look], [3.5, 0], [5.2, 0], [5.5, 26], [5.9, 0], [8.8, 0], [9.4, g.look]],
    tilt: [[1.6, 0], [2.2, -12], [3.0, -12], [3.4, 0]],
    jaw: [[0, 14], [1.2, 14], [1.6, 2], [2.3, 2], [2.5, 12], [2.7, 2], [2.9, 12], [3.1, 2]],
    ears: [[0, 0.3], [1.4, 0.3], [2.0, -0.8], [5.2, -0.5], [5.5, 0.3], [6.2, -0.5], [8.4, -0.6], [9.4, -1]],
    tail: [[0, 46], [1.4, 46], [2.1, -8], [3.6, 10], [8.4, 4], [9.4, -22]],
    wag: [[0, 1], [1.2, 1], [1.9, 0], [3.7, 0.25], [8.4, 0]],
    brow: [[0, 0.2], [1.5, 0.2], [2.1, -1]],
    bow: [[3.5, 0], [3.9, 0.55], [4.9, 0.55], [5.2, 0], [6.3, 0], [6.7, 0.55], [8.0, 0.55], [8.4, 0]],
  }, { seed: 2 });
  step(SAY.hungry, LENGTH.hungry, { show: [...put(...word('Dog', 'DOG', 'कुत्ता', { x: MEADOW })), ...put(hungry), STILL], stand: STAND_IN_MEADOW });
}

/* 3. The bone: it stands in the tall grass; he sees it, goes to it, takes it, turns to the child with it and jumps for joy. */
{
  const g = faces(-1);
  const TAKES = 3.3;
  const reach = { nod: 46, bow: 0.8, look: 26 };
  const there = mouthAt(AT_BONE, -90, reach);
  const start = HERE - 0.1;
  const way = [
    stay(0, start, g.yaw), stay(0.9, start, g.yaw), stay(1.35, start, -90),
    ...walk(1.45, start, 2.4, AT_BONE, -90).slice(1),
    stay(4.3, AT_BONE, -90), stay(4.9, AT_BONE, g.yaw),
    stay(5.5, AT_BONE, g.yaw, { arc: 0.17 }), stay(5.95, AT_BONE, g.yaw), stay(6.15, AT_BONE, g.yaw, { arc: 0.13 }), stay(6.55, AT_BONE, g.yaw),
  ];
  const finds = dog('dog3', way, {
    walk: [[1.35, 0], [1.6, 1], [2.2, 1], [2.45, 0]],
    nod: [[0, g.nod + 6], [0.4, g.nod + 6], [0.8, 4], [2.3, 0], [2.9, reach.nod], [TAKES + 0.15, reach.nod], [4.0, -6], [4.4, -4], [4.9, g.nod - 4], [9, g.nod - 4]],
    look: [[0, g.look], [0.4, g.look], [0.8, -50], [0.95, -50], [1.35, 0], [2.4, 0], [2.9, reach.look], [4.3, 16], [4.9, g.look]],
    ears: [[0, -1], [0.45, 0.9], [9, 0.7]],
    tail: [[0, -22], [0.6, 40], [4.2, 58]],
    wag: [[0, 0], [0.6, 0.5], [3.5, 1]],
    brow: [[0, -1], [0.5, 0.6]],
    eyes: [[0.3, 1], [0.6, 1.25], [2.4, 1.25], [2.9, 1], [4.6, 1], [5.0, 1.15]],
    bow: [[2.4, 0], [2.9, reach.bow], [TAKES + 0.15, reach.bow], [3.95, 0]],
    jaw: [[2.4, 0], [2.9, 26], [TAKES - 0.05, 26], [TAKES + 0.12, 9]],
    hold: [[TAKES - 0.04, 0], [TAKES + 0.06, 1]],
    skew: 10,
  }, { seed: 3 });
  // The bone in the grass: standing up out of it, leaning; gone the moment he has it.
  const lies = { at: there, roll: 58, stop: true };
  const found = bone('boneFound', [{ t: 0, ...lies, size: 1 }, { t: TAKES - 0.02, ...lies, size: 1 }, { t: TAKES + 0.05, ...lies, size: TINY }]);
  step(SAY.bone, LENGTH.bone, { show: [...put(...word('Bone', 'BONE', 'हड्डी', { x: MEADOW })), ...put(finds, found), STILL], stand: STAND_IN_MEADOW });
}

/*
 * 4. The bridge: he sets off for home and the child goes along with him (two seconds: the voice waits for it). At the
 * foot of the bridge he stops and looks across at his house on the far bank; then he trots onto the bridge, tail high.
 */
{
  const FOOT = -1.72;
  const SETS_OFF = 0.7, AT_FOOT = 2.5, GOES = 5.0, THERE = 8.2;
  const way = [
    stay(0, AT_BONE, -FACE.yaw), stay(0.25, AT_BONE, -FACE.yaw), stay(SETS_OFF, AT_BONE, 90),
    ...walk(SETS_OFF, AT_BONE, AT_FOOT, FOOT, 90).slice(1),
    ...walk(GOES, FOOT, THERE, ON_BRIDGE, 90),
  ];
  const crosses = dog('dog4', way, {
    walk: [[SETS_OFF - 0.1, 0], [SETS_OFF + 0.2, 1], [AT_FOOT - 0.3, 1], [AT_FOOT, 0], [GOES - 0.1, 0], [GOES + 0.3, 0.9], [THERE - 0.4, 0.9], [THERE, 0]],
    nod: [[0, FACE.nod - 4], [0.3, FACE.nod - 4], [0.8, -6], [AT_FOOT, -6], [3.0, -15], [4.6, -13], [GOES + 0.2, -8], [THERE, -8], [10.6, -6], [12.5, 10]],
    look: [[0, -FACE.look], [0.3, -FACE.look], [0.7, 0], [1.2, toChild(90, 16)], [THERE, toChild(90, 16)], [9.2, toChild(90, 34)], [11.5, toChild(90, 34)], [12.5, toChild(90, 30)]],
    ears: [[0, 0.6], [AT_FOOT, 0.4], [3.0, 1], [GOES, 0.3], [11.6, 0.3], [12.5, 0.8]],
    tail: [[0, 58], [GOES, 66]],
    wag: [[0, 0.9], [0.7, 0.3], [AT_FOOT, 0.3], [3.0, 0.9], [GOES, 0.5], [THERE, 0.5], [9.5, 0.25]],
    brow: [[0, 0.5]],
    jaw: [[0, 9]],
    hold: [[0, 1]],
    skew: -16,
    mirror: true,
    // His picture comes into the water as he comes over it, and not before.
    seen: [[0, 0], [GOES + 0.5, 0], [GOES + 1.3, 0.82]],
  }, { seed: 4 });
  step(SAY.bridge, LENGTH.bridge, { show: [...put(...word('Bridge', 'BRIDGE', 'पुल')), ...put(crosses), STILL] });
}

/* 5. The water: his nose goes down over the edge, and under the water line a dog with a bone looks up at him. */
{
  const SEES = 3.0;
  const looks = dog('dog5', [stay(0, ON_BRIDGE, 90)], {
    nod: [[0, 10], [0.9, 10], [1.9, DOWN.nod], [SEES, DOWN.nod], [SEES + 0.25, DOWN.nod - 9], [SEES + 0.8, DOWN.nod], [8, DOWN.nod]],
    look: [[0, toChild(90, 30)], [0.9, toChild(90, 30)], [1.9, DOWN.look]],
    tilt: [[6.3, 0], [6.8, 13], [7.6, 13], [8.2, -11], [8.9, -11], [9.4, 0]],
    ears: [[0, 0.8], [1.0, 0.2], [SEES, 0.2], [SEES + 0.3, 1]],
    tail: [[0, 60], [SEES, 60], [SEES + 0.4, 34]],
    wag: [[0, 0.2], [SEES, 0.2], [SEES + 0.2, 0], [6.5, 0.3]],
    brow: [[0, 0.3], [SEES, 0.3], [SEES + 0.3, 0.9]],
    eyes: [[SEES, 1], [SEES + 0.25, 1.28]],
    gaze: [[0.9, 0], [1.9, DOWN.gaze]],
    jaw: [[0, 9]],
    hold: [[0, 1]],
    skew: -12,
    mirror: true,
    seen: [[0, 0.82], [SEES - 0.3, 0.82], [SEES + 0.3, 1]],
    otherBone: [[4.5, 1], [4.9, 1.22], [5.5, 1]],
  }, { seed: 5 });
  step(SAY.water, LENGTH.water, { show: [...put(...word('Water', 'WATER', 'पानी')), ...put(looks), STILL] });
}

/** How much bigger the bone in the water looks to him. */
const BIGGER = 1.42;

/* 6. Greedy: the bone in the water swells; he thinks of having two. */
{
  const THINKS = 2.3;
  const wants = dog('dog6', [stay(0, ON_BRIDGE, 90)], {
    nod: [[0, DOWN.nod], [THINKS, DOWN.nod], [THINKS + 0.5, DOWN.nod - 16], [5.2, DOWN.nod - 14], [6.0, DOWN.nod + 4]],
    look: [[0, DOWN.look]],
    ears: [[0, 1]],
    tail: [[0, 34], [1.0, 52]],
    wag: [[0, 0.2], [1.2, 0.7], [THINKS, 1]],
    brow: [[0, 0.9], [1.0, 1]],
    eyes: [[0, 1.28], [0.9, 1.4], [THINKS, 1.4], [THINKS + 0.5, 1.2], [6.0, 1.36]],
    gaze: [[0, DOWN.gaze], [THINKS, DOWN.gaze], [THINKS + 0.5, -8], [5.2, -8], [6.0, DOWN.gaze]],
    jaw: [[0, 9]],
    hold: [[0, 1]],
    skew: -12,
    mirror: true,
    seen: [[0, 1]],
    otherBone: [[0.3, 1], [1.3, BIGGER]],
  }, { seed: 6 });
  const cloud = {
    id: 'thinks', build: 'thinkbubble', contact: false, castShadow: false,
    params: { wide: 0.92, from: THINKS, bones: 2, toX: -0.56, toY: -0.36 },
    position: at(1.34, 2.52, Z - 0.05),
  };
  step(SAY.greedy, LENGTH.greedy, { show: [...put(...word('Greedy', 'GREEDY', 'लालची')), ...put(wants, cloud), STILL] });
}

/* 7. The bark: his mouth opens, he barks twice, the bone drops out of it and falls, splash, and the rings break up the dog in the water. */
const BARKS = [2.45, 3.15];
const DROPS = 3.2;
const SPLASH = 3.95;
/** Where the bone goes in: under his mouth, in front of the bridge's edge. */
const fromMouth = mouthAt(ON_BRIDGE, 90, { nod: DOWN.nod - 12, look: DOWN.look });
const IN = [round(fromMouth[0] + 0.06), WATER.top, round(Z + BRIDGE.width / 2 + 0.1)];
/** How far it has sunk by the end of the bark step, and no further: the next step takes it down. */
const SUNK = [round(IN[0] + 0.12), round(WATER.top - 0.36), IN[2]];
/** Where it comes to rest: on the bed, near the back, where the caption bar of the flat view does not hide it, and beside the dog in the water, not behind him. */
const BED = [0.93, 0.115, round(Z - 0.2)];
{
  const bark = (b) => [[b - 0.14, DOWN.nod], [b, DOWN.nod - 14], [b + 0.3, DOWN.nod - 2]];
  const yap = (b) => [[b - 0.12, 20], [b, 42], [b + 0.26, 24]];
  const barks = dog('dog7', [stay(0, ON_BRIDGE, 90)], {
    nod: [[0, DOWN.nod + 4], [1.0, DOWN.nod], ...bark(BARKS[0]), ...bark(BARKS[1]), [SPLASH, DOWN.nod], [SPLASH + 0.2, DOWN.nod - 12], [5.0, DOWN.nod + 4]],
    look: [[0, DOWN.look]],
    ears: [[0, 1], [SPLASH, 1], [5.2, 0.2], [6.5, -0.7]],
    tail: [[0, 52], [SPLASH, 56], [SPLASH + 0.3, 30], [6.5, -6]],
    wag: [[0, 1], [SPLASH, 1], [SPLASH + 0.15, 0]],
    brow: [[0, 1], [SPLASH, 1], [SPLASH + 0.4, 0], [6.2, -0.9]],
    eyes: [[0, 1.36], [SPLASH, 1.3], [SPLASH + 0.2, 1.48], [6.0, 1.2]],
    gaze: [[0, DOWN.gaze]],
    jaw: [[0, 9], [1.0, 9], [1.9, 20], ...yap(BARKS[0]), ...yap(BARKS[1]), [SPLASH, 26], [6.4, 20], [8.5, 8]],
    hold: [[DROPS - 0.03, 1], [DROPS + 0.03, 0]],
    skew: -12,
    mirror: true,
    seen: [[0, 1]],
    otherBone: [[0, BIGGER], [1.6, 1.15]],
  }, { seed: 7, calls: BARKS[0] - 0.05, sound: 'dog.mp3' });
  // The bone, from his mouth to the water: it turns over as it falls, faster and faster, goes in, and sinks slowly.
  const fall = (k) => ({
    t: DROPS + (SPLASH - DROPS) * k,
    at: [fromMouth[0] + (IN[0] - fromMouth[0]) * k, fromMouth[1] + (IN[1] - fromMouth[1]) * k * k, fromMouth[2] + (IN[2] - fromMouth[2]) * k],
    yaw: 38 * (1 - k), roll: 200 * k,
  });
  const inMouth = { at: fromMouth, yaw: 38, roll: 0, stop: true };
  const falls = bone('boneFalls', [
    { t: 0, ...inMouth, size: TINY }, { t: DROPS - 0.03, ...inMouth, size: TINY }, { t: DROPS, ...inMouth, size: 1 },
    fall(0.3), fall(0.55), fall(0.8), { ...fall(1), size: 1 },
    { t: SPLASH + 0.5, at: [IN[0] + 0.02, WATER.top - 0.13, IN[2]], yaw: 0, roll: 228, size: 1 },
    { t: SPLASH + 2.4, at: [IN[0] + 0.07, WATER.top - 0.24, IN[2]], yaw: 0, roll: 196, size: 1 },
    { t: 10, at: SUNK, yaw: 0, roll: 222, size: 1 },
  ], { mirror: true });
  const splashes = water('waterSplash', { splash: SPLASH, splashX: IN[0], splashZ: round(IN[2] - Z) });
  step(SAY.bark, LENGTH.bark, { show: [...put(...word('Woof', 'WOOF', 'भौं!', { from: BARKS[0] - 0.1 })), ...put(barks, falls, splashes)] });
}

/* 8. Gone: the bone sinks slowly to the bed and lies there; the water is still; the dog in the water has no bone, and does whatever he does. */
{
  const OUT = 3.0, LANDS = 4.0, KNOWS = 4.6;
  const stares = dog('dog8', [stay(0, ON_BRIDGE, 90)], {
    nod: [[0, DOWN.nod + 4], [OUT, DOWN.nod + 6], [3.4, DOWN.nod], [7.0, DOWN.nod], [7.5, DOWN.nod - 20], [8.3, DOWN.nod - 20], [8.9, DOWN.nod], [10.2, DOWN.nod]],
    look: [[0, DOWN.look]],
    tilt: [[3.5, 0], [4.0, 15], [4.8, 15], [5.4, -15], [6.2, -15], [6.8, 0]],
    ears: [[0, -0.7], [3.4, -0.4], [7.4, 0.4], [9.2, -0.6]],
    tail: [[0, -6], [7.2, -6], [7.6, 22], [9.0, 22], [9.6, -10]],
    wag: [[0, 0], [7.4, 0], [7.7, 0.7], [8.9, 0.7], [9.3, 0]],
    brow: [[0, -0.9]],
    eyes: [[0, 1.2], [3.2, 1.1]],
    gaze: [[0, DOWN.gaze]],
    jaw: [[0, 8], [1.5, 2], [9.0, 2], [9.5, 24], [10.3, 2]],
    mirror: true,
    seen: [[0, 1]],
  }, { seed: 8 });
  // Down, down, down: it rocks from side to side as it sinks, settles on the bed, and lies there to the end of the step.
  const down = (k, side) => SUNK.map((v, i) => round(v + (BED[i] - v) * k + (i === 0 ? side : 0)));
  const sinks = bone('boneSinks', [
    { t: 0, at: SUNK, roll: 222, size: 1 },
    { t: 1.3, at: down(0.34, 0.05), roll: 196, size: 1 },
    { t: 2.6, at: down(0.68, -0.02), roll: 206, size: 1 },
    { t: LANDS, at: BED, yaw: 14, roll: 180, size: 1, stop: true },
  ]);
  step(SAY.gone, LENGTH.gone, { show: [...put(...word('Reflection', 'REFLECTION', 'परछाईं', { from: KNOWS })), ...put(stares, sinks), STILL] });
}

/* 9. Sad: he lifts an empty mouth, looks at the child, droops, and walks slowly off the bridge to his house. */
{
  const GOES = 5.0, THERE = 10.2;
  const way = [stay(0, ON_BRIDGE, 90), ...walk(GOES, ON_BRIDGE, THERE, NEAR_HOME, 90)];
  const leaves = dog('dog9', way, {
    walk: [[GOES - 0.1, 0], [GOES + 0.4, 0.62], [THERE - 0.5, 0.62], [THERE, 0]],
    nod: [[0, DOWN.nod], [0.5, DOWN.nod], [1.5, 14], [2.6, 16], [3.6, 34], [THERE, 36]],
    look: [[0, DOWN.look], [1.5, toChild(90, 62)], [2.7, toChild(90, 62)], [3.6, toChild(90, 20)]],
    ears: [[0, -0.6], [1.5, -1]],
    tail: [[0, -10], [2.6, -34]],
    wag: [[0, 0]],
    brow: [[0, -1]],
    eyes: [[0, 1.1], [2.8, 1.1], [3.6, 0.92]],
    gaze: [[0, DOWN.gaze], [0.5, DOWN.gaze], [1.5, 0], [2.7, 0], [3.6, 20]],
    jaw: [[0, 2], [1.4, 0]],
    mirror: true,
    seen: [[0, 1]],
  }, { seed: 9 });
  step(SAY.sad, LENGTH.sad, { show: [...put(...word('Sad', 'SAD', 'उदास', { from: 2.7 })), ...put(leaves), STILL] });
}

/* 10. The moral: he stands by his house with his head low and nothing in his mouth; the water is still and empty. */
{
  const f = faces(1);
  // The last few steps to his house, while the child goes along to him.
  const way = [...walk(0, NEAR_HOME, 1.1, AT_HOME, 90), stay(1.7, AT_HOME, f.yaw)];
  const sorry = dog('dog10', way, {
    walk: [[0, 0.62], [0.8, 0.62], [1.1, 0]],
    mirror: true,
    seen: [[0, 1], [1.1, 0]],
    nod: [[0, 36], [4.6, 36], [5.4, f.nod + 2], [7.4, f.nod + 2], [8.2, 30]],
    look: [[0, toChild(90, 20)], [1.1, toChild(90, 20)], [1.7, f.look * 0.5], [4.6, f.look * 0.5], [5.4, f.look], [7.4, f.look], [8.2, f.look * 0.6]],
    tilt: [[5.2, 0], [5.8, -10], [7.4, -10], [8.0, 0]],
    ears: [[0, -1]],
    tail: [[0, -34]],
    wag: [[0, 0]],
    brow: [[0, -1]],
    jaw: [[0, 0]],
    eyes: [[0, 0.92], [5.2, 0.92], [5.6, 1.06]],
    gaze: [[0, 20], [4.6, 20], [5.4, 0], [7.4, 0], [8.2, 18]],
  }, { seed: 10 });
  step(SAY.moral, LENGTH.moral, { show: [...put(...word('Moral', "DON'T BE GREEDY", 'लालच मत करो', { x: BY_HOME - 0.3, widest: 2.6 })), ...put(sorry), STILL], stand: STAND_BY_HOME });
}

/* ---------------------------------------------------------------- stage -- */

const props = [];
const prop = (p) => props.push(p);

prop({ build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a6a3a', strength: 0.3 } });
prop({
  build: 'dogbank', position: at(0, 0, Z), contact: false,
  _comment: 'The near bank, on the child\'s left: the meadow where the story begins. A slice of earth with turf on top, round at its outer end; a tuft of tall grass at that end, where the bone is found.',
  params: { inner: -WATER.half, outer: BANK.left, front: DEEP, back: -DEEP, height: BANK.top, tuft: TUFT, seed: 3 },
});
prop({
  build: 'dogbank', position: at(0, 0, Z), contact: false,
  _comment: 'The far bank, on the child\'s right: where his house stands.',
  params: { inner: WATER.half, outer: BANK.right, front: DEEP, back: -DEEP, height: BANK.top, seed: 8 },
});
prop({
  build: 'dogbridge', position: at(0, 0, Z), contact: false,
  _comment: 'The bridge: a low arch of planks from bank to bank, with a handrail on its far side only, so the dog walks in front of it. Its picture is in the water under it.',
  params: { half: BRIDGE.half, width: BRIDGE.width, ends: BRIDGE.ends, rise: BRIDGE.rise },
});
prop({
  build: 'dogkennel', position: at(HOME.x, BANK.top, Z - 0.08), rotation: '0 -14 0', contact: false,
  _comment: 'His house: "he wanted to eat it alone, at home", and at the end "he walked home slowly".',
  params: { size: HOME.size },
});

const stage = {
  id: STAGE,
  _comment:
    'The place of The Greedy Dog: a plain cream page, and on it one small set seen from the side, like a slice cut out of the world. ' +
    'A low wooden bridge crosses a slice of bright blue water whose top is a little under the child\'s eyes; a green bank stands at each end, the left one a meadow with a tuft of tall grass, the right one with the dog\'s own house on it. ' +
    'The water itself, the dog, the bone and the words are the lesson\'s (the water has to splash in one step). Nothing else is here: no tree, no hill, no sky. ' +
    'It was a village stream with houses, a tree and hills, seen from above, and the dog and his picture in the water were small things in the middle of it. ' +
    'Drawn by app/src/builders/studio.js and greedydog.js. The child sits at 0 0 0 and looks along -z; for the first three steps the lesson stands them before the meadow, and for the last one before the house. WRITTEN BY tools/build/storydog.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5 },
  sun: { position: '-1.6 9 4.5', color: '#fff6e6', intensity: 0.95, _comment: 'High, and a little in front of the set: it lights the dog\'s face and side, and his shadow falls on the planks under him.' },
  light: { sky: '#ffffff', ground: '#f6e6c2', intensity: 0.58, _comment: 'Plenty of soft light from all round, and warm from below: his chin and belly are never dark.' },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: at(0, 0, Z), contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props: props.map((p) => JSON.parse(JSON.stringify(p))),
};

/* --------------------------------------------------------------- lesson -- */

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Greedy Dog, on one plain page with one small set seen from the side: a low wooden bridge over a slice of bright blue water, a green bank at each end, and the dog\'s house on the far bank. ' +
    'The dog is a big toy dog (`toydog`, app/src/builders/greedydog.js) who walks, puts his nose down, opens his mouth, pricks and droops his ears, carries and wags his tail and holds a bone across his jaws. ' +
    'The water line is at the child\'s eye: the dog is just above it and his picture just below it, the same dog upside down, blue and wavering, doing all he does (`mirror`). ' +
    '"Hello kids!" in the meadow on the near bank with the story\'s name; he is hungry and sniffs about; a bone stands in the tall grass and he takes it, shows it and jumps for joy; ' +
    'he sets off for home with the child going along (`stand`), looks across at his house from the foot of the bridge and trots onto it; he looks down, and a dog with a bone looks up; that bone swells, and he thinks of two bones; ' +
    'he opens his mouth and barks twice, his bone drops, splash, rings run along the water line and the picture breaks up; the bone sinks to the bed and lies there, the water settles, and the dog in the water has no bone and copies all he does; ' +
    'he lifts an empty mouth, droops and walks slowly to his house; the moral there, the child gone along to him, with the water still and empty beside him. ' +
    'The lines say "bone" (the sheet says roti), so it is a bone. One word a step, in solid letters with its Hindi under it in the same ink. ' +
    'Covers the sheet\'s English "Story: The Greedy Dog" and Hindi "कहानी: लालची कुत्ता". Words, place and parts all come from tools/build/storydog.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
