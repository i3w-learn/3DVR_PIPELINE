#!/usr/bin/env node
/**
 * Lay the "myself" lesson out: Meena, her age, her family and her home, on a
 * plain page of one warm colour.
 *
 *   node tools/build/myself.js     rewrites app/lessons/eng-lkg-myself.json
 *                                  and app/stages/meenastudio.json
 *
 * ## What was wrong
 *
 * The lesson was taught in the home yard. Round Meena stood a hand pump and a
 * bucket, a washing line, a shed, a fence and banana plants; her name and
 * her age were piled over the thatch of the roof; and seen from a step back
 * the family was four small figures in a wide yard of sand with red letters
 * lying across them. Nothing in the yard was about Meena.
 *
 * ## What it is now
 *
 * A page of one soft peach (app/stages/meenastudio.json) with nothing on it
 * but a low round stand, a paler panel behind it, and what the voice is
 * saying:
 *
 *   "Hello kids! My name is Meena. …"   Meena alone, in the middle, on a
 *                               rangoli. MEENA comes up over her head as she
 *                               says her name; a big 4 and four balloons, one
 *                               after another, at one side as she says her
 *                               age; GIRL at the other side as she says that
 *   "This is my mother."        Meena steps back to make room, and her mother
 *                               comes to stand beside her, MOTHER over her head
 *   "This is my father."        her father, beside her mother
 *   "This is my brother, Raju." her brother, on Meena's other side: the four
 *                               of them are now one row across the page
 *   "This is my home. …"        their house comes up behind the four of them,
 *                               MY HOME across its roof
 *   "Now you tell us — …"       Meena comes forward alone again and asks:
 *                               YOUR NAME? at one side as she asks the first,
 *                               YOUR AGE? at the other as she asks the second
 *
 * ## The stand, and why everybody is near
 *
 * The first time this was laid out on the plain page, everybody stood on the
 * floor three metres off: on a teacher's flat screen that is four small
 * figures low in the middle with a great deal of empty peach over them. The
 * words of the lesson lie over the bottom of that screen and hide the floor
 * nearer than two and a half metres, so nobody on the floor can come nearer.
 *
 * So everybody is on a stand half a metre high (`STAND`), as at a school
 * function, and near: Meena under two metres from the child when she is
 * alone, the row between two and a half and three. Her feet are just over
 * the words, the family and their names fill the middle, and a tall panel of
 * a paler peach with round shoulders (`BACK`) stands behind the stand like
 * the back of a stage, so that what is left of the page is a margin round a
 * picture. Nothing is further to either side than about 35 degrees, and the
 * top of the tallest thing with a name on it (the father's name; MY HOME on
 * the roof) is under 30 degrees up, so a child in a headset sees all of it
 * without turning or tipping their head.
 *
 * ## The rules of the page
 *
 * A word is never on top of a person: a name is straight over the head of
 * the one it names, and everything else has a space of its own beside Meena.
 * Only what is being said is written, so there is one thing to read at a
 * time. One colour means one thing all through: her name and "your name" are
 * the same red, her age and "your age" the same blue. Every word comes in
 * the same way (it grows, a little too big, and settles), every English
 * word is in the same solid letters, and every Hindi one on the same white
 * card under it.
 *
 * The family is a row of four by how wide each looks from the child's seat:
 * nobody stands in front of anybody, the row is as far to the left of the
 * middle as to the right, and all of it is inside about 35 degrees to either
 * side. Because three people join one, Meena cannot be both the middle of
 * the page when she is alone and one of a row that is centred: so she takes
 * one step back and aside as her mother comes, and one step forward again
 * when she asks her questions. She is one figure all through; her part is
 * scored by the seconds of the whole lesson (`meenaPart`).
 *
 * ## The words
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are
 * what the lesson has always said, in the same order, so every clip still
 * belongs to its step and no step is shorter than it was. Marathi and Odia
 * come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-myself';
const STAGE = 'meenastudio';

/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0.2 };

/* ---------------------------------------------------------- the colours -- */

/** The page: one soft peach all round. Meena's orange and blue, the white cards and every colour of letter stand out from it. */
const PAGE = '#ffe3c8';
/** What a colour means: it is the same all through the lesson. */
const INK = {
  name: '#d01c5b',    // Meena's name, and "your name?"
  age: '#1c5fd4',     // her age, and "your age?"
  girl: '#7b2fbe',
  mother: '#00897b',
  father: '#1c5fd4',
  brother: '#2e8b3a',
  home: '#7b2fbe',
};
const CARD = '#ffffff';

/* ----------------------------------------------------------- the people -- */

/**
 * The family. Each is a very little taller than life, and all by the same
 * amount, so the father is still the tallest and Meena the smallest. (They
 * were 1.3 times life when they stood three metres off on the floor; on the
 * stand they are near, and at that size the father's head and his name were
 * too high to see without looking up.) Nobody walks about: each rocks a
 * very little from side to side, the children a little more than their
 * parents, so that they are four people and not four pictures.
 *
 * The mother's model came with one pose, standing, and is stood in it
 * (`clip`). The father's came with ten seconds of shifting his weight from
 * foot to foot, his legs a stride apart and his body leaning: in a row for a
 * photograph he looked as if he were falling over, and a clip named with
 * `clip` begins at a different moment every time the lesson is opened, so he
 * could not be told to stand still that way either. So his part is scored
 * (`stand`): the first moments of that movement, where he is upright with
 * his arms down, played slowly there and back, which is a man breathing.
 */
const GROWN = 1.05;
const FAMILY = {
  meena: { model: 'realgirl', tall: 1.05 * GROWN },
  mother: { model: 'realwoman', tall: 1.6 * GROWN, clip: 'mixamo.com', rock: { period: 11, swing: 3 } },
  father: { model: 'realman', tall: 1.72 * GROWN, stand: { clip: 'mixamo.com', from: 0, to: 0.8, speed: 0.4 }, rock: { period: 13, swing: 3 } },
  brother: { model: 'realboy', tall: 1.18 * GROWN, rock: { period: 8.5, swing: 5 } },
};

/**
 * The stand everybody is on: a low round platform, like the one at a school
 * function, cream on top and a deeper peach round its side.
 *
 * It is there for the flat screen a teacher watches. The words of the lesson
 * lie over the bottom of that screen, and they hide the floor nearer than
 * about two and a half metres: so a girl on the floor can come no nearer than
 * that, and a girl of four that far off is a small figure under a great deal
 * of empty page. On a stand half a metre high her feet are that much higher
 * in the picture, and she can stand under two metres away and fill it. Its
 * front edge is just far enough off (`front`) for the edge and a little of
 * its side to be seen over the words.
 */
const STAND = { tall: 0.5, front: 1.6, deep: 2.35, wide: 4.6, cap: 0.035, border: 0.09, top: '#ffd3a0', rim: '#f09a6a', side: '#cf6c42' };
/** Where its middle is, and the height everybody's feet are at. */
STAND.z = EYE.z - STAND.front - STAND.deep / 2;
const FLOOR = STAND.tall;
/** How far a place is from the child's eyes, along the floor. */
const off = ({ x, z }) => Math.hypot(x - EYE.x, z - EYE.z);

/** Where Meena stands when she is alone: the middle of the page, at the front of the stand. */
const ALONE = { x: 0, z: -1.65 };
/**
 * The row of four, left to right as the child sees them: the parents a step
 * behind the children, as they stand for a photograph.
 */
const ROW = {
  father: { x: -1.5, z: -2.8 },
  mother: { x: -0.5, z: -2.8 },
  meena: { x: 0.42, z: -2.35 },
  brother: { x: 1.28, z: -2.35 },
};

/* ------------------------------------------------------------ the words -- */

const HELLO = {
  length: 9500,
  say: { en: 'Hello kids! My name is Meena. I am four years old. I am a girl.', hi: 'नमस्ते बच्चो! मेरा नाम मीना है। मैं चार साल की हूँ। मैं एक लड़की हूँ।' },
};

/** The one who is named in each step after the first: the word over their head, and its Hindi. */
const NAMED = [
  {
    who: 'mother', word: 'MOTHER', hindi: 'माँ', length: 8000,
    say: { en: 'This is my mother.', hi: 'यह मेरी माँ हैं।' },
  },
  {
    who: 'father', word: 'FATHER', hindi: 'पिता', length: 8000,
    say: { en: 'This is my father.', hi: 'यह मेरे पिता हैं।' },
  },
  {
    who: 'brother', word: 'BROTHER', hindi: 'भाई', length: 8000,
    say: { en: 'This is my brother, Raju.', hi: 'यह मेरा भाई राजू है।' },
  },
];

const TOGETHER = {
  word: 'MY HOME', hindi: 'मेरा घर', length: 9000,
  say: { en: 'This is my home. I live here with my family.', hi: 'यह मेरा घर है। मैं अपने परिवार के साथ यहाँ रहती हूँ।' },
};

const ASK = {
  length: 10000,
  say: { en: 'Now you tell us — what is your name? How old are you?', hi: 'अब तुम बताओ — तुम्हारा नाम क्या है? तुम कितने साल के हो?' },
};

/**
 * The second of a step at which a thing is said, and so comes up. Measured
 * from the pauses in the four recordings (English, Hindi, Marathi, Odia),
 * which do not keep time with each other: each is a moment inside its
 * sentence in English and Hindi, and in Marathi, the slowest, about half a
 * second before the sentence begins. Every one of them is before the end of
 * the shortest recording of its step, so nothing comes up after the voice
 * has stopped in any language.
 */
const SAID = {
  name: 1.9, age: 3.3, girl: 5.15,  // "My name is Meena." "I am four years old." "I am a girl."
  person: 0.75,                     // "This is my mother.": her name, once she is standing there
  home: 1.0,                        // "This is my home.": its name, once it is standing there
  yourName: 1.6, yourAge: 3.0,      // "what is your name?" "How old are you?"
};

/* ------------------------------------------------------------- the tools -- */

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));
/** As good as not there: a thing that has not come yet. */
const TINY = 0.001;
/** Long after any step has ended. */
const ALWAYS = 120;

/** How far a thing at `x z` must be turned to face the child, in degrees. */
const facing = ({ x, z }) => Math.round((Math.atan2(EYE.x - x, EYE.z - z) * 180) / Math.PI);

/** How wide a word is, in metres, in letters `tall` metres high. */
const wide = (text, tall) => tall / letterHeight(font, text, Infinity, 1);

/**
 * Not there until second `t` of each step that shows it; then it grows, a
 * little too big, and settles. A step's seconds begin at nothing, so shown
 * again in a later step it comes up again at the same moment.
 */
function later(object, t) {
  const { arrive, ...same } = object;
  const here = object.position.split(' ').map(Number);
  const place = (when, size) => ({ t: r3(when), at: here, yaw: 0, size, stop: true });
  const from = Math.max(0.05, t);
  return {
    ...same,
    perform: { exact: true, path: [place(0, TINY), place(from, TINY), place(from + 0.24, 1.12), place(from + 0.4, 1), place(ALWAYS, 1)] },
  };
}

/** A word in solid letters, its middle at `x`, its feet at `y`, square to the way the child faces. */
const letters = (id, text, [x, y, z], height, color) => ({
  id, build: 'letter3d', contact: false, castShadow: false,
  params: { char: text, height, depth: r3(Math.max(0.06, height * 0.3)), drop: 0, color, float: false, shadow: false, spacing: SPACING },
  position: at(x, y, z),
});

/** The Hindi on a white card, its middle at `x`, its foot at `y`. */
const card = (id, text, [x, y, z], height) => ({
  id, build: 'glyph', contact: false, castShadow: false,
  params: { char: text, height, card: CARD },
  position: at(x, y, z),
});

/**
 * The look of a sign, for every metre it is from the child: how tall its
 * letters and its card are, the room between them, how far over a head it
 * is, and how wide it may be. So a name over a parent, a step further off,
 * looks the same size as one over a child.
 */
const LOOK = { tall: 0.079, card: 0.065, gap: 0.016, lift: 0.018, widest: 0.41 };
/** When Meena is alone there is room, and what is written is bigger. */
const LOOK_ALONE = { tall: 0.114, card: 0.082, gap: 0.023, lift: 0.036, widest: 0.6 };
/** A sign's sizes at a place. */
const signAt = (where, look = LOOK) => {
  const d = off(where);
  return { tall: r3(look.tall * d), cardTall: r3(look.card * d), gap: r3(look.gap * d), lift: r3(look.lift * d), widest: r3(look.widest * d) };
};
/** The sizes of everything written beside Meena when she is alone: her own name's. */
const SIGN = signAt(ALONE, LOOK_ALONE);
SIGN.card = SIGN.cardTall;

/**
 * A sign: the word in solid letters with its Hindi on a card under it, the
 * card's foot at `foot`, both straight over `x z`, both coming up at second
 * `t`. No wider than `widest`: a long word is in smaller letters.
 */
function sign(key, word, hindi, color, { x, z }, foot, t, { tall = SIGN.tall, cardTall = SIGN.card, gap = SIGN.gap, widest = SIGN.widest } = {}) {
  const height = Math.min(tall, Math.floor((widest / wide(word, 1)) * 100) / 100);
  return [
    later(letters(`word${key}`, word, [x, r3(foot + cardTall + gap), z], height, color), t),
    later(card(`hindi${key}`, hindi, [x, foot, z], cardTall), t + 0.12),
  ];
}

/** One of the family standing at a place, turned to the child. */
function person(id, who, where, more = {}) {
  const one = FAMILY[who];
  const grown = r3(one.tall / library[need(one.model)].height);
  const object = {
    id, model: one.model,
    position: at(where.x, FLOOR, where.z), rotation: `0 ${facing(where)} 0`, scale: at(grown, grown, grown),
    ...more,
  };
  if (one.clip) object.clip = one.clip;
  return object;
}

/**
 * One of the family whose own movement is scored (`stand`), standing at a
 * place: not there until lesson second `comes`, when they grow as everybody
 * else does on arriving, and then standing, breathing, and rocking a very
 * little from side to side. By the seconds of the whole lesson, so that they
 * come once and are simply there in the steps after.
 */
function scored(id, who, where, comes) {
  const one = FAMILY[who];
  const grown = r3(one.tall / library[need(one.model)].height);
  const here = [where.x, FLOOR, where.z];
  const face = facing(where);
  const still = (t, size, yaw = face) => ({ t: r3(t), at: here, yaw, size, stop: true });
  const half = one.rock.period / 2;
  const rocking = Array.from({ length: 10 }, (_, k) => still(comes + 0.6 + half / 2 + k * half, 1, face + (k % 2 ? -1 : 1) * one.rock.swing));
  return {
    id, model: one.model,
    position: at(...here), rotation: `0 ${face} 0`, scale: at(grown, grown, grown),
    perform: {
      clock: 'lesson', exact: true,
      moves: { stand: { ...one.stand, back: true } },
      play: [{ t: 0, move: 'stand' }],
      path: [still(0, TINY), still(comes, TINY), still(comes + 0.42, 1.08), still(comes + 0.6, 1), ...rocking, still(ALWAYS * 2, 1)],
    },
  };
}

/**
 * Meena's part, by the seconds of the whole lesson. She stands in the middle
 * of the page; as the second step begins she takes one step, with a little
 * hop, to her place in the row; as the last step begins she takes one step
 * forward again; and all the while she rocks a very little from side to
 * side, facing the child again whenever a step ends. `starts` is the second
 * at which each step begins, and `ends` the second at which the lesson does.
 *
 * One figure and one part, so nothing about her jumps when a step changes;
 * and because a step that has run its time moves on by itself, the seconds
 * of the lesson always say which step she is in.
 */
function meenaPart(starts, ends) {
  const alone = [ALONE.x, FLOOR, ALONE.z];
  const row = [ROW.meena.x, FLOOR, ROW.meena.z];
  const [front, inRow] = [facing(ALONE), facing(ROW.meena)];
  const HOP = { begun: 0.15, landed: 0.7, high: 0.1 };
  const SWING = 5;
  const path = [];
  const stand = (t, where, yaw, more = {}) => path.push({ t: r3(t), at: where, yaw, stop: true, ...more });
  /** Rocking at a place from one second to another, about `every` seconds a swing, and facing the child at the end. */
  const rock = (from, to, where, yaw, every) => {
    const swings = Math.max(1, Math.round((to - from) / every));
    const each = (to - from) / swings;
    for (let k = 0; k < swings; k++) stand(from + each * (k + 0.5), where, yaw + (k % 2 ? -SWING : SWING));
    stand(to, where, yaw);
  };
  const [family, asks] = [starts[1], starts[starts.length - 1]];
  stand(0, alone, front);
  rock(0, family, alone, front, 4.75);
  stand(family + HOP.begun, alone, front, { arc: HOP.high });
  stand(family + HOP.landed, row, inRow);
  rock(family + HOP.landed, asks, row, inRow, 4.6);
  stand(asks + HOP.begun, row, inRow, { arc: HOP.high });
  stand(asks + HOP.landed, alone, front);
  // And on, for as long as the last step is left on the screen after the lesson is over.
  rock(asks + HOP.landed, ends + 93, alone, front, 4.65);
  stand(ends + 1000, alone, front);
  return { clock: 'lesson', exact: true, path };
}

const ids = (list) => list.map((made) => made.id);

/* ------------------------------------------------------------- the place -- */

/*
 * The stand everybody is on. It is part of the page, not of the lesson: it
 * is there before Meena and after her, and no step shows or hides it.
 */
const ROUND = 0.84; // how wide the builder's cylinder is, for a height of one
/** A round slab `wide` by `deep`, its foot at height `foot`, `thick` metres thick. */
const slab = (id, color, wide, deep, foot, thick, more = {}) => ({
  id, build: 'solidshape', contact: false,
  params: { kind: 'cylinder', size: 1, color, rough: 0.9 },
  position: at(0, r3(foot), STAND.z),
  scale: at(r3(wide / ROUND), r3(thick), r3(deep / ROUND)),
  ...more,
});
const stand = [
  // Its body, the deeper colour; a lip a little wider than the body; and the floor of it, a paler round inside a border.
  slab('stand', STAND.side, STAND.wide, STAND.deep, 0, STAND.tall - STAND.cap),
  slab('standLip', STAND.rim, STAND.wide + 0.1, STAND.deep + 0.1, STAND.tall - STAND.cap, STAND.cap - 0.004, { castShadow: false }),
  slab('standFloor', STAND.top, STAND.wide + 0.1 - 2 * STAND.border, STAND.deep + 0.1 - 2 * STAND.border, STAND.tall - 0.004, 0.003, { castShadow: false }),
];

/*
 * Behind the stand, a tall panel of a paler peach with round shoulders: the
 * back of the stage, and the page everything is seen against. It takes no
 * light and no shadow (`flat`), so it is one even tone as the wall is.
 */
const BACK = { z: -13.5, wide: 23.7, top: 10.8, foot: -2.7, round: 3.7, thick: 0.02, color: '#fff0de' };
const flat = (id, kind, position, scale, more = {}) => ({
  id, build: 'solidshape', contact: false, castShadow: false,
  params: { kind, size: 1, color: BACK.color, flat: true },
  position, scale, ...more,
});
const back = [
  flat('back', 'cube', at(0, BACK.foot, BACK.z), at(BACK.wide, r3(BACK.top - BACK.round - BACK.foot), BACK.thick)),
  flat('backTop', 'cube', at(0, r3(BACK.top - BACK.round), BACK.z), at(r3(BACK.wide - 2 * BACK.round), BACK.round, BACK.thick)),
  ...[-1, 1].map((side) => flat(`backShoulder${side < 0 ? 'Left' : 'Right'}`, 'cylinder',
    at(r3(side * (BACK.wide / 2 - BACK.round)), r3(BACK.top - BACK.round), BACK.z),
    at(r3((2 * BACK.round) / ROUND), BACK.thick, r3((2 * BACK.round) / ROUND)), { rotation: '90 0 0' })),
];

const stage = {
  id: STAGE,
  _comment:
    'The page the lesson about myself is taught on (tools/build/myself.js): one soft peach all round, overhead and underfoot, and nothing in it. ' +
    'The lesson puts a low round stand on it and a paler panel behind that, and stands Meena on the stand, then her family beside her one at a time, then their house behind them. ' +
    'It was the home yard, where a hand pump, a washing line, a shed and banana plants stood round her and her name lay over the thatch of the roof. ' +
    'Written by tools/build/myself.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-5 9 8', color: '#fff4e2', intensity: 2.1,
    _comment: 'To the left of the child and behind them: the front of everyone is in the light, and their shadows fall back and to the right.',
  },
  light: { sky: '#fff7ec', ground: '#ffd2a6', intensity: 0.35 },
  shadows: true,
  shadow: {
    extent: 15, mapSize: 3072, centre: '0 0 -5', contact: 0.3,
    _comment: 'Wide enough for the house behind the family as well as the family. No contactLift: everybody stands on the stand, and the soft patch under each is at their own feet, not on the floor inside it.',
  },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a4a1c', strength: 0.42 } },
    ...back,
    ...stand,
  ],
};

/* ------------------------------------------------------------ the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
/** How high the top of someone's head is, standing on the stand. */
const head = (who) => FLOOR + FAMILY[who].tall;

/*
 * Meena alone, on her rangoli. She is the same figure in every step: what
 * she does in each is her part (`meenaPart`), written once every step's
 * length is known, at the foot of this file.
 */
const RANGOLI = { wide: 0.56 };
const rangoli = {
  id: 'rangoli', model: need('realrangoli'), contact: false, castShadow: false,
  position: at(ALONE.x, r3(FLOOR + 0.004), ALONE.z),
  scale: at(r3(RANGOLI.wide / library.realrangoli.width), 1, r3(RANGOLI.wide / library.realrangoli.depth)),
};
const meena = person('meena', 'meena', ALONE);

// "My name is Meena.": her name, straight over her head.
const nameSign = sign('Meena', 'MEENA', 'मीना', INK.name, ALONE, r3(head('meena') + SIGN.lift), SAID.name);

/*
 * "I am four years old.": at the child's right of her, a big 4, YEARS under
 * it, and four balloons that come up one after another and hang over it, one
 * for each year.
 */
const AGE = { x: 0.94, four: 0.36, years: 0.16, foot: 0.8, balloon: 0.215 };
const age = (() => {
  const z = ALONE.z;
  const cardTop = AGE.foot + SIGN.card;
  const years = r3(cardTop + SIGN.gap);
  const four = r3(years + AGE.years + 0.07);
  return {
    top: r3(four + AGE.four),
    middle: r3(four + AGE.four / 2),
    things: [
      later(letters('wordFour', '4', [AGE.x, four, z], AGE.four, INK.age), SAID.age),
      later(letters('wordYears', 'YEARS', [AGE.x, years, z], AGE.years, INK.age), SAID.age + 0.12),
      later(card('hindiYears', 'चार साल', [AGE.x, AGE.foot, z], SIGN.card), SAID.age + 0.24),
    ],
  };
})();
const BALLOONS = ['realpinkballoonlight', 'realyellowballoonlight', 'realblueballoonlight', 'realgreenballoonlight'];
const balloons = BALLOONS.map((model, i) => {
  const grown = r3(AGE.balloon / library[need(model)].height);
  // An arch of four over the 4: none touches another, so they can be counted.
  const spot = [[-0.27, 0.0], [-0.09, 0.085], [0.09, 0.085], [0.27, 0.0]][i];
  const to = [r3(AGE.x + spot[0]), r3(age.top + 0.07 + spot[1]), r3(ALONE.z - 0.2)];
  // Each comes up from behind the 4, so none crosses the face of a word on its way.
  const from = [r3(AGE.x + spot[0] * 0.3), r3(age.middle - AGE.balloon / 2), to[2]];
  const t = SAID.age + 0.25 + i * 0.3;
  return {
    id: `balloon${i + 1}`, model, contact: false, castShadow: false,
    position: at(...from), scale: at(grown, grown, grown),
    perform: {
      exact: true,
      bob: { high: 0.016, every: r3(3 + i * 0.35) },
      path: [
        { t: 0, at: from, yaw: 0, size: TINY, stop: true },
        { t: r3(t), at: from, yaw: 0, size: TINY, stop: true },
        { t: r3(t + 0.1), at: from, yaw: 0, size: 0.6, stop: true },
        { t: r3(t + 0.7), at: to, yaw: 0, size: 1, stop: true },
        { t: ALWAYS, at: to, yaw: 0, size: 1, stop: true },
      ],
    },
  };
});

// "I am a girl.": at the child's left of her, as far from her as the 4 is on the other side.
const GIRL = { x: -AGE.x, tall: SIGN.tall };
const girl = sign('Girl', 'GIRL', 'लड़की', INK.girl, { x: GIRL.x, z: ALONE.z }, r3(age.middle - GIRL.tall / 2 - SIGN.gap - SIGN.card), SAID.girl, { tall: GIRL.tall });

const hello = [rangoli, meena, ...nameSign, ...age.things, ...balloons, ...girl];
objects.push(...hello);
step(HELLO.say, HELLO.length, { show: ids(hello) });

/*
 * Her family, one at a time. As her mother comes, Meena takes a step back and
 * aside, into her place in the row; after that she stands in it.
 */

const here = [];
NAMED.forEach((each) => {
  const comes = steps.reduce((sum, made) => sum + made.duration, 0) / 1000;
  const one = FAMILY[each.who].stand
    ? scored(each.who, each.who, ROW[each.who], comes)
    : person(each.who, each.who, ROW[each.who], { arrive: 'pop', turn: FAMILY[each.who].rock });
  // The parents stand a step further off than the children: their names are that much bigger, so all three look one size.
  const look = signAt(ROW[each.who]);
  const name = sign(each.who[0].toUpperCase() + each.who.slice(1), each.word, each.hindi, INK[each.who], ROW[each.who], r3(head(each.who) + look.lift), SAID.person, look);
  objects.push(one, ...name);
  here.push(one.id);
  step(each.say, each.length, { show: [meena.id, ...here, ...ids(name)] });
});

/*
 * "This is my home. I live here with my family.": the house comes up behind
 * the four of them, as wide as the row, and MY HOME is written across its
 * roof, over the heads of the family and clear of all of them.
 */
const HOUSE = { model: 'realthatchhouse', tall: 5.3, x: 0, z: -7.4, yaw: 0 };
const house = (() => {
  const grown = r3(HOUSE.tall / library[need(HOUSE.model)].height);
  return {
    id: 'home', model: HOUSE.model, contact: false,
    position: at(HOUSE.x, 0, HOUSE.z), rotation: `0 ${HOUSE.yaw} 0`, scale: at(grown, grown, grown),
    arrive: { how: 'pop', duration: 0.8 },
  };
})();
const HOME_SIGN = { x: HOUSE.x, z: -4.46, foot: 2.82, tall: 0.42, card: 0.3, gap: 0.07 };
const homeSign = (() => {
  const { x, z, foot, tall, card: cardTall } = HOME_SIGN;
  const words = TOGETHER.word.split(' ');
  const gap = 0.5 * tall;
  const total = words.reduce((sum, text) => sum + wide(text, tall), 0) + gap * (words.length - 1);
  let left = x - total / 2;
  const made = words.map((text, i) => {
    const width = wide(text, tall);
    const middle = left + width / 2;
    left += width + gap;
    return later(letters(`wordHome${i + 1}`, text, [r3(middle), r3(foot + cardTall + HOME_SIGN.gap), z], tall, INK.home), SAID.home + i * 0.12);
  });
  return [...made, later(card('hindiHome', TOGETHER.hindi, [x, foot, z], cardTall), SAID.home + 0.3)];
})();
objects.push(house, ...homeSign);
step(TOGETHER.say, TOGETHER.length, { show: [meena.id, ...here, house.id, ...ids(homeSign)] });

/*
 * "Now you tell us — what is your name? How old are you?": Meena comes
 * forward alone, onto her rangoli, and asks. Each question is written at one
 * side of her as she asks it, in the colour her own answer had.
 */
const QUESTION = { x: 0.94, your: 0.108, word: 0.16, foot: 1.1, card: SIGN.card, cardWide: 0.7 };
/** The same card, `width` metres wide: the two questions' cards are one size, so the two sides of Meena match. */
const wider = (made, width) => ({ ...made, params: { ...made.params, width } });
function question(key, word, hindi, color, side, t) {
  const x = side * QUESTION.x;
  const z = ALONE.z;
  const wordFoot = r3(QUESTION.foot + QUESTION.card + SIGN.gap);
  const yourFoot = r3(wordFoot + QUESTION.word + 0.065);
  return [
    later(letters(`wordYour${key}`, 'YOUR', [x, yourFoot, z], QUESTION.your, color), t),
    later(letters(`word${key}`, word, [x, wordFoot, z], QUESTION.word, color), t + 0.1),
    later(wider(card(`hindi${key}`, hindi, [x, QUESTION.foot, z], QUESTION.card), QUESTION.cardWide), t + 0.22),
  ];
}
const askName = question('NameAsked', 'NAME?', 'तुम्हारा नाम ?', INK.name, -1, SAID.yourName);
const askAge = question('AgeAsked', 'AGE?', 'तुम्हारी उम्र ?', INK.age, 1, SAID.yourAge);
objects.push(...askName, ...askAge);
step(ASK.say, ASK.length, { show: [rangoli.id, meena.id, ...ids(askName), ...ids(askAge)] });

// Every step's length is known now: Meena's part, from the first second of the lesson to the last.
{
  const starts = steps.map((_, i) => steps.slice(0, i).reduce((sum, made) => sum + made.duration, 0) / 1000);
  const ends = steps.reduce((sum, made) => sum + made.duration, 0) / 1000;
  meena.perform = meenaPart(starts, ends);
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Meena, her age, her family and her home, on a plain page of one soft peach (app/stages/meenastudio.json). ' +
    '"Hello kids! My name is Meena. I am four years old…" first: Meena alone in the middle, on a rangoli; MEENA comes up over her head as she says her name, a big 4 with YEARS and four balloons (one for each year, one after another) at one side as she says her age, and GIRL at the other side as she says that. ' +
    'Then Meena takes a step back to make room and her family comes to stand beside her one at a time and stays (her mother, her father, her brother Raju), each with who they are in solid letters and in Hindi straight over their own head while they are being named: a row of four, nobody in front of anybody. ' +
    'Meena is one figure all through, and her part (where she stands, her two steps, her rocking) is scored by the seconds of the whole lesson; her father stands in the first, upright moments of the movement his model came with, played slowly there and back. ' +
    'Then their house comes up behind the four of them with MY HOME across its roof, and last Meena comes forward alone and asks the child: YOUR NAME? at one side and YOUR AGE? at the other, each as she asks it, in the colour her own name and age had. ' +
    'A word is never on top of a person, and only what is being said is written. ' +
    'Meena and Raju are figures of children downloaded for this lesson (Raju\'s arms were put down by tools/build/raju.js); everyone is a very little taller than life, all by the same amount (1.05 times). ' +
    'Everybody stands on a low round stand half a metre high, near the child, with a paler round-shouldered panel behind it: on a flat screen the lesson\'s words hide the near floor, and on the stand the family fills the picture instead of standing small and low in it. ' +
    'The words are what the lesson has always said, so every clip is the old one. ' +
    'Words, layout and the page all come from tools/build/myself.js: change them there.',
  objects,
  steps,
};

const stagePath = stageFile(STAGE);
await fs.writeFile(stagePath, `${JSON.stringify(stage, null, 2)}\n`);
console.log(`${path.relative(ROOT, stagePath)}: the page`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
