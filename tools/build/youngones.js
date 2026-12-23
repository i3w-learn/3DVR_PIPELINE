#!/usr/bin/env node
/**
 * Lay the animals-and-their-young-ones lesson out on its plain page.
 *
 *   node tools/build/youngones.js     rewrites app/stages/younglawn.json
 *                                     and app/lessons/evs-lkg-animal-babies.json
 *
 * The page is one pale colour all round, with one round of soft sky blue on
 * it, and in front of the child one low oval stand, smooth and pale green
 * like a mown lawn. Nothing else: no field, no hills, no sky with clouds. The
 * mothers and their young ones are the only things to look at, and each is
 * big: a mother is close on half as tall as the picture.
 *
 * First all five families at once, as a class is photographed: the cow and
 * the sheep on a step at the back of the lawn, the dog, the cat and the hen
 * in a row in front of it, and as the voice says "every animal has a baby"
 * each one's young one pops up beside her. Five pairs, each mother with her
 * young one at her side, none in front of another.
 *
 * Then one mother at a time comes onto the lawn and stops close in front of
 * the child, turns her head to them, and her name comes down over her: COW.
 * In the next step her young one comes to her from the right, and its own
 * name comes down over it, on the same line and the same size: CALF. It
 * skips, goes right up to her, she turns her head to it and lowers it, and
 * three tiny hearts go up from between their noses and fade, well under the
 * names. Cow and calf, sheep and lamb, dog and puppy, cat and kitten, hen and
 * chick.
 *
 * A mother and her young one look like one family. The cow is the calf's own
 * model, drawn big, longer in the body and smaller in the head: smooth, black
 * and white, with a kind dark eye (the library's cow is cut from flat facets
 * and has no eye to speak of; its bull is the same; its zebu is a grey humped
 * bull with long horns). The lamb is a small sheep with a lamb's big head.
 * The cat and her kitten are made for this lesson from simple shapes (`softcat`
 * in app/src/builders/younglife.js): round, ginger, with pointed ears, big
 * eyes, a pink nose, whiskers and a striped tail. The library's two cats were
 * a thin grey cat filmed washing a paw, face down, and a black toy with no
 * nose or mouth.
 *
 * How each one comes is what it can do. The sheep, the dog and the hen walk;
 * the lamb and the puppy run. The cow, her calf and the chick have no walk of
 * their own: the cow grows up out of the lawn where she stands, and the calf
 * and the chick come skipping, as young ones do. The cats sit, and come in
 * jumps.
 *
 * (Until 23 December 2026 this was in a meadow under a strong sky, with hills
 * and far trees; the animals were a quarter to a third as tall as the picture;
 * the cow was the faceted one beside the smooth calf; the cat was the thin
 * grey one with her kitten's face hidden against her; the cat and the hen
 * stood on two bales of straw as big as they were; a heart balloon on a
 * string hung between the two names; the young one's name was smaller than
 * its mother's; and in the hello picture ten animals stood in one line, each
 * young one across its mother's legs.)
 *
 * The sheet asked for: LKG EVS "Animals and their young ones": cow and calf,
 * hen and chick, cat and kitten.
 *
 * WHEN a thing moves is written here, in seconds from the start of its step,
 * to the pace of the voice; change the second, not the words. The voice was
 * recorded for these lines: they are kept word for word, with their lengths.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-animal-babies';
const STAGE = 'younglawn';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const cap = (text) => text[0].toUpperCase() + text.slice(1);
const TINY = 0.0001;
const DEG = Math.PI / 180;

/* ----------------------------------------------------------- the place -- */

/** The child's eye, and how many pixels a metre is at one metre off in the teacher's flat view: what "big enough" is measured with. */
const EYE = 1.25;
const FOCAL = 437;

/** The page, the round of sky on it, and the lawn: its middle, half its width and depth, and how high its top is. */
const PAGE = '#edf6fc';
const SKY = '#c5e3f7';
const LAWN = { z: -3.15, wide: 2.9, deep: 1.65, high: 0.45 };
const H = LAWN.high;

const stage = {
  id: STAGE,
  _comment:
    'The page the mothers and their young ones are shown on: one pale colour all round, overhead and underfoot, with one big round of soft sky blue on it, and in front of the child a low oval stand, smooth and pale green like a lawn. ' +
    'Nothing else is here but the animals the lesson brings. Drawn by app/src/builders/studio.js and younglife.js (`lawnstand`). ' +
    'WRITTEN BY tools/build/youngones.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Low: it is kept for a little shine on fur and feathers; a bright sky washes their colours out.' },
  sun: { position: '-4.5 7.5 6', color: '#fff4e2', intensity: 1.2, _comment: 'To the child\'s left, in front of the lawn and above it: every face is in the light, and each animal throws a short soft shadow back and to the right across the lawn.' },
  light: { sky: '#ffffff', ground: '#dcefc9', intensity: 0.58 },
  shadows: true,
  shadow: { extent: 6, mapSize: 3072, centre: `0 0 ${LAWN.z}`, contact: 0.3, contactLift: 0.012, _comment: 'Everything is on the lawn, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: `0 ${EYE} 0`, facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#5f8fae', strength: 0.16 } },
    {
      build: 'lawnstand', position: at(0, 0, LAWN.z), contact: false,
      params: { wide: LAWN.wide, deep: LAWN.deep, high: H, color: '#b9e193', side: '#9fd27f', foot: '#86c26c', glow: 4.6, glowAt: { x: 0, y: 2.1, z: -3.55 }, glowColor: SKY },
      _comment: 'The lawn, its front edge a metre and a half from the child, and far behind it the round of sky: every animal and every name is seen against that round.',
    },
  ],
};

/* ------------------------------------------------------------ the cast -- */

/** The hen standing with her head up, looking about: the end of her pecking animation. In the rest of it her head is down and, from where the child stands, hidden behind her body. */
const LOOK = { clip: 'peck_idle2', from: 6.9, to: 8.5, back: true, speed: 0.5 };

/**
 * Each animal: its model (or, for the cats, what it is built by), how tall it
 * is drawn in a pair step (picture-book big, each young one a good half of its
 * mother), and the pieces of its own animation it uses: `go` as it comes,
 * `rest` once it is there. One with no `go` has no walk of its own. `hop` is
 * how high a young one skips. `long` draws a body that much longer than its
 * model's (a cow from her calf's model). `head` is the bones of its neck and
 * head, nearest the body first, for turning its face to the child and
 * lowering it; `big` draws its head that much bigger or smaller. `sway` is
 * what swings all the time: a tail, an ear. One that `sits` gathers itself
 * and springs when it jumps.
 */
const CAST = {
  cow: {
    model: 'realcalf', tall: 1.62, long: 1.16, hop: 0.1,
    head: ['neck.x_06', 'head.x_07'], big: 0.9,
    sway: { 'c_tail_00.x_0120': [0, 0, 11, 2.4], 'c_ear_01.l_079': [0, 9, 5, 3.1], 'c_ear_01.r_077': [0, 9, 5, 3.1, 1.2] },
  },
  calf: {
    model: 'realcalf', tall: 0.98, hop: 0.14,
    head: ['neck.x_06', 'head.x_07'], big: 1.1,
    sway: { 'c_tail_00.x_0120': [0, 0, 22, 0.9], 'c_ear_01.l_079': [0, 12, 6, 1.7], 'c_ear_01.r_077': [0, 12, 6, 1.7, 0.6] },
  },
  sheep: {
    model: 'realsheep', tall: 1.35, go: { clip: 'Animation', speed: 1.2 }, rest: { clip: 'Animation', from: 0, to: 0 }, hop: 0.08,
    head: ['Neck3_17', 'Head_16'], sway: { Tail1_9: [0, 0, 16, 1.3] },
  },
  lamb: {
    model: 'realsheep', tall: 0.8, go: { clip: 'Animation', speed: 1.9 }, rest: { clip: 'Animation', from: 0, to: 0 }, hop: 0.13,
    head: ['Neck3_17', 'Head_16'], big: 1.16, sway: { Tail1_9: [0, 0, 26, 0.45] },
  },
  dog: {
    model: 'realdog', tall: 1.28, go: { clip: 'Animation', speed: 1.3 }, rest: { clip: 'Animation', from: 0, to: 0 }, hop: 0.08,
    head: ['Neck3_12', 'Head_1'], sway: { Tail1_37: [0, 0, 20, 0.6] },
  },
  puppy: {
    model: 'realpuppy', tall: 0.76, go: { clip: 'Animation', speed: 2.1 }, rest: { clip: 'Animation', from: 0, to: 0 }, hop: 0.11,
    head: ['Dog_Neck_TopSHJnt_19'], sway: { Dog_Tail_01_02SHJnt_42: [0, 0, 28, 0.32] },
  },
  cat: { build: 'softcat', tall: 1.26, sits: true, hop: 0.1 },
  kitten: { build: 'softcat', tall: 0.78, big: 1.2, sits: true, hop: 0.09 },
  hen: { model: 'realhen', tall: 1.3, go: { clip: 'walk01', speed: 1.1 }, rest: LOOK, hop: 0.06 },
  chick: { model: 'realchick', tall: 0.66, rest: { clip: 'Take 001', speed: 1.2 }, hop: 0.07 },
};
for (const one of Object.values(CAST)) {
  if (one.model) one.scale = round(one.tall / library[need(one.model)].height);
}

/**
 * How the bones of `who`'s neck and head are turned and moved: `face` is how
 * many degrees its face is turned to its own left from the start (to its
 * right is less than none), `turns` a list of [degrees to its left, degrees
 * down, from second, to second] it turns further, one after another. The
 * turn is shared out along its neck.
 */
function heads(who, { face = 0, turns = [] } = {}) {
  const c = CAST[who];
  if (!c.head) return {};
  const n = c.head.length;
  const bend = {}, nod = {};
  c.head.forEach((bone, i) => {
    const last = i === n - 1;
    bend[bone] = [0, round(face / n), 0, ...(last && c.big ? [c.big] : [])];
    if (turns.length) nod[bone] = turns.map(([left, down, from, to]) => [round(down / n), round(left / n), 0, from, to]);
  });
  return { bend, ...(turns.length ? { nod } : {}) };
}

/**
 * One of the cast, `size` times its pair-step size, playing the part `score`
 * (see app/src/behaviours/perform.js). `head` is how its face is turned (see
 * `heads`); `cat`, what a cat is told (see `softcat`).
 */
const animal = (id, who, score, { head, cat, size = 1 } = {}) => {
  const c = CAST[who];
  const first = score.path[0];
  if (c.build) {
    return {
      id, build: c.build, contact: false,
      position: at(...first.at),
      params: { tall: round(c.tall * size), head: c.big ?? 1, seed: id.length + (who === 'kitten' ? 3 : 0), ...cat },
      // One that springs is drawn a little taller at the top of each jump, and as it is everywhere it is not gathered.
      perform: { ...score, exact: true, stretch: 0.1, path: score.path.map((here) => ({ squash: 1, ...here })) },
    };
  }
  const s = round(c.scale * size);
  return {
    id, model: c.model, contact: false,
    position: at(...first.at),
    scale: at(s, s, round(s * (c.long ?? 1))),
    perform: {
      ...score,
      ...heads(who, head),
      ...(c.sway ? { sway: c.sway } : {}),
    },
  };
};
/** Its own small movement while it keeps still, from second `lead` of it. */
const resting = (who, lead = 0) => {
  const rest = CAST[who].rest;
  return rest ? { moves: { rest: { ...rest, ...(lead ? { lead: round(lead) } : {}) } }, play: [{ t: 0, move: 'rest' }] } : {};
};

/** A young one cannot keep still: a little skip on the spot at each of these seconds. */
const skips = (who, spot, yaw, when = []) => when.flatMap((t) => [
  { t, at: spot, yaw, stop: true, arc: CAST[who].hop },
  { t: round(t + 0.42), at: spot, yaw, stop: true },
]);

/** It is not there, and then in a third of a second it is: it grows up out of the lawn at `spot` with a little hop, from second `t`. */
const grows = (spot, yaw, t = 0.1, high = 0.1) => [
  { t: 0, at: spot, yaw, size: TINY, stop: true },
  { t, at: spot, yaw, size: TINY, stop: true, arc: high },
  { t: round(t + 0.4), at: spot, yaw, size: 1, stop: true },
];

/**
 * What a young one does once it has reached `spot`: it skips at the seconds
 * `when`, and at second `n` it goes right up to its mother, to `close`, and
 * stays there against her.
 */
const thenNuzzles = (who, spot, close, yaw, when, n) => [
  ...skips(who, spot, yaw, when),
  { t: n, at: spot, yaw, stop: true, arc: round(CAST[who].hop * 0.7) },
  { t: round(n + 0.4), at: close, yaw, stop: true },
  { t: 30, at: close, yaw, stop: true },
];

/**
 * Walking or running in: it grows up at `from`, a little way along the lawn,
 * and comes to `spot`, there at second `t`; `then` is what it does after.
 */
const walksIn = (id, who, from, spot, yaw, t, then, more) => {
  const c = CAST[who];
  // The last half metre it comes straight to its place, turning as it stops.
  const near = [round(spot[0] + Math.sign(from[0] - spot[0]) * 0.4), spot[1], round(spot[2] + (from[2] - spot[2]) * 0.18)];
  return animal(id, who, {
    moves: { go: c.go, rest: c.rest },
    play: [{ t: 0, move: 'go' }, { t: round(t - 0.15), move: 'rest', fade: 0.3 }],
    path: [
      { t: 0, at: from, size: TINY }, { t: 0.3, at: [round(from[0] + (near[0] - from[0]) * 0.25), from[1], round(from[2] + (near[2] - from[2]) * 0.25)], size: 1 },
      { t: round(t - 0.5), at: near }, { t, at: spot, yaw, stop: true },
      ...(then ?? [{ t: 30, at: spot, yaw, stop: true }]),
    ],
  }, more);
};

/**
 * Hopping in: it grows up at `from` and comes to `spot` in `n` even hops,
 * each `each` seconds long and `high` metres high, the first at second `t0`;
 * `then` is what it does after.
 */
const hopsIn = (id, who, from, spot, yaw, { n, t0 = 0.35, each, high }, then, more) => {
  const sits = CAST[who].sits;
  const way = from[0] > spot[0] ? -90 : 90;
  // One that sits jumps as it is turned; the others look where they are going.
  const turned = sits ? yaw : way;
  const places = [{ t: 0, at: from, yaw: turned, size: TINY, stop: true }, { t: 0.3, at: from, yaw: turned, size: 1, stop: true }];
  let here = from;
  for (let i = 0; i < n; i += 1) {
    const to = [0, 1, 2].map((k) => round(from[k] + ((spot[k] - from[k]) * (i + 1)) / n));
    places.push({ t: round(t0 + i * each), at: here, yaw: i === n - 1 ? yaw : turned, stop: true, arc: high, ...(sits ? { squash: 0.86 } : {}) });
    here = to;
  }
  const t = round(t0 + n * each);
  places.push({ t, at: spot, yaw, stop: true, ...(sits ? { squash: 0.84 } : {}) });
  if (sits) places.push({ t: round(t + 0.3), at: spot, yaw, stop: true });
  places.push(...(then ?? [{ t: 30, at: spot, yaw, stop: true }]));
  return animal(id, who, { ...resting(who), path: places }, more);
};

/* ----------------------------------------------------------- the names -- */

const font = await loadFont();
const tables = await loadTables();

/** A mother's name is purple and her young one's is red, each with a darker side: both stand out from the page and the round of sky. */
const INK = { mother: ['#7a3fb0', '#3d1f5c'], young: ['#d6332b', '#7a1712'] };
/**
 * Every name is one size on the child's eye, however far off its pair
 * stands: so many pixels of the teacher's view for the letters and for the
 * Hindi card, and at most so many across. `gap` is the room between an
 * animal, a card and a word, in the same pixels; `drop` is how far the
 * letters fall in, in metres.
 */
const NAME = { letters: 50, card: 38, widest: 270, gap: 8, apart: 40, drop: 0.9 };
/** So many pixels, as metres at `far` metres off. */
const metres = (px, far) => (px * far) / FOCAL;
/** How wide a name is, its letters `tall` high: two words stand side by side with a gap of 0.45 of that between them (see `signs`). */
const wideAt = (word, tall) => {
  const parts = word.split(' ');
  return tall * (parts.reduce((sum, text) => sum + 1 / letterHeight(font, text, Infinity, 1), 0) + 0.45 * (parts.length - 1));
};
/** The way a thing at (x, z) is turned when it faces the child. */
const towards = (x, z) => Math.atan2(-x, -z) / DEG;

/** How tall the letters of `word` are, and its Hindi card, `far` metres off; and how wide the wider of the two is. */
function nameSize(word, hindi, far, widest = NAME.widest) {
  const tall = round(Math.min(metres(NAME.letters, far), metres(widest, far) / wideAt(word, 1)));
  const card = round(metres(NAME.card, far));
  // A card is about a quarter of its height wide for each mark of its word, and a little more for its edges.
  return { tall, card, wide: Math.max(wideAt(word, tall), card * (0.25 * [...hindi].length + 0.45)) };
}

/**
 * A name: solid letters with their feet at height `line`, its Hindi card
 * under them, its middle at `x` and `z`. Every name stands square to the
 * child's view, as a line of print does: turned towards them, one that is
 * up above their eye would slope. It comes at second `t` (the letters drop
 * in, the card grows): a name is not put up over a place its animal has not
 * reached. `t` left out, it is simply there. `widest` is for a name longer
 * than an animal's: the lesson's own.
 */
function name(key, word, hindi, kind, x, line, z, t, widest) {
  const far = -z;
  const { tall, card } = nameSize(word, hindi, far, widest);
  const gap = metres(NAME.gap, far);
  const made = signs(font, {
    word: { x, y: line, z, most: tall, widest: 9 },
    hindi: { y: round(line - gap - card), height: card },
  })(key, word, hindi, INK[kind][0], { side: INK[kind][1] });
  for (const one of made) {
    if (one.build === 'letter3d') {
      // Thin, still letters with no light behind them: on the pale round a halo is a smudge, and a thick side leans.
      Object.assign(one.params, { float: false, depth: 0.05, halo: 0, drop: t === undefined ? 0 : NAME.drop });
      if (t) one.params.wait = round(Math.max(0, t - 0.1));
    } else {
      delete one.arrive;
      if (t !== undefined) {
        const where = one.position.split(' ').map(Number);
        one.perform = {
          exact: true,
          path: [{ t: 0, at: where, size: TINY, stop: true }, { t: round(t + 0.5), at: where, size: TINY, stop: true }, { t: round(t + 0.9), at: where, size: 1, stop: true }, { t: 30, at: where, size: 1, stop: true }],
        };
      }
    }
  }
  return made;
}

/**
 * Where across the two names of a pair stand: each over its own animal (`over`),
 * moved apart just as far as leaves clear page between them.
 */
function namesAcross(pair, far) {
  const a = nameSize(pair.mother.word, pair.mother.hindi, far).wide / 2;
  const b = nameSize(pair.young.word, pair.young.hindi, far).wide / 2;
  let [left, right] = pair.over;
  const short = metres(NAME.apart, far) - ((right - b) - (left + a));
  if (short > 0) { left -= short / 2; right += short / 2; }
  return [round(left), round(right)];
}
/** The height of the foot of the letters of a name over a thing whose top is at `top`, `far` metres off. */
const lineOver = (top, far) => round(top + metres(NAME.gap * 1.4 + NAME.card + NAME.gap, far));

/* ---------------------------------------------------------- the hearts -- */

/**
 * Three tiny soft hearts that go up from `from`, over a young one's head and
 * between the two noses, from second `t`, and fade. `under` is how high the
 * foot of the lowest name card is: they are gone a good way below it.
 */
const hearts = (id, from, t, under) => {
  const far = -from[2];
  const rise = Math.min(metres(56, far), under - from[1] - metres(46, far));
  if (rise < metres(30, far)) throw new Error(`${id}: the hearts have no room under the names`);
  return {
    id, build: 'lovehearts', contact: false, castShadow: false,
    position: at(...from),
    params: { count: 3, size: round(metres(21, far)), rise: round(rise), life: 1.5, wait: t, every: 0.4 },
  };
};

/* ----------------------------------------------------------- the pairs -- */

/** The second a young one goes right up to its mother; she lowers her head to it, and the hearts go up a little after. */
const NUZZLE = 5.3;

/**
 * Each pair: `m` is where the mother stands and `y` where her young one
 * comes to stand, left and right of the middle; `yaw` how each is turned
 * there (the mother to her right and the young one to its left, so they are
 * nose to nose and the child sees the side of both, and something of each
 * face). `in` is the second the mother is in her place and `to` the second
 * the young one reaches her; `skips` are the seconds it skips beside her
 * afterwards; `close` is where it stands when it has gone right up to her,
 * and `heart` where their two noses are then. `over` is where across each
 * name stands, over its own animal, and `top` how tall the mother is with
 * her ears. `face` is how far each turns its face to the child, and `down`
 * how far the mother lowers her head to her young one.
 */
const PAIRS = [
  {
    mother: { who: 'cow', word: 'COW', hindi: 'गाय', say: { en: 'This is a cow.', hi: 'यह गाय है।' } },
    young: { who: 'calf', word: 'CALF', hindi: 'बछड़ा', say: { en: 'And this is her baby — a calf.', hi: 'और यह उसका बच्चा — बछड़ा।' } },
    m: [-0.74, H, -2.6], y: [1.36, H, -2.5], close: [1.0, H, -2.48], yaw: [64, -60], in: 0.6, to: 2.5, skips: [3.6, 4.3],
    heart: [0.5, H + 1.04, -2.3], over: [-0.64, 1.1], top: 1.68, face: [-34, 26], down: 24,
    // The cow has no walk of her own: she grows up out of the lawn where she stands.
    mother_in: (p, more) => animal('cowIn', 'cow', { path: [...grows(p.m, p.yaw[0], 0.1, 0.06), { t: 30, at: p.m, yaw: p.yaw[0], stop: true }] }, more),
    // The calf comes skipping: four skips across the lawn.
    young_in: (p, then, more) => hopsIn('calf', 'calf', [2.3, H, -2.62], p.y, p.yaw[1], { n: 4, each: 0.5, high: 0.2 }, then, more),
  },
  {
    mother: { who: 'sheep', word: 'SHEEP', hindi: 'भेड़', say: { en: 'This is a sheep.', hi: 'यह भेड़ है।' } },
    young: { who: 'lamb', word: 'LAMB', hindi: 'मेमना', say: { en: 'And this is her baby — a lamb.', hi: 'और यह उसका बच्चा — मेमना।' } },
    m: [-0.65, H, -2.1], y: [0.92, H, -2.02], close: [0.69, H, -2.0], yaw: [66, -62], in: 1.4, to: 2.3, skips: [3.5, 4.2],
    heart: [0.36, H + 0.86, -1.88], over: [-0.53, 0.8], top: 1.37, face: [-40, 30], down: 20,
    mother_in: (p, more) => walksIn('sheepIn', 'sheep', [-1.75, H, -2.3], p.m, p.yaw[0], p.in, null, more),
    young_in: (p, then, more) => walksIn('lamb', 'lamb', [1.75, H, -2.25], p.y, p.yaw[1], p.to, then, more),
  },
  {
    mother: { who: 'dog', word: 'DOG', hindi: 'कुत्ता', say: { en: 'This is a dog.', hi: 'यह कुत्ता है।' } },
    young: { who: 'puppy', word: 'PUPPY', hindi: 'पिल्ला', say: { en: 'And this is her baby — a puppy.', hi: 'और यह उसका बच्चा — पिल्ला।' } },
    m: [-0.7, H, -2.22], y: [0.9, H, -2.1], close: [0.69, H, -2.08], yaw: [70, -62], in: 1.4, to: 2.2, skips: [3.5, 4.2],
    heart: [0.62, H + 0.92, -1.95], over: [-0.55, 0.88], top: 1.3, face: [-40, 30], down: 22,
    mother_in: (p, more) => walksIn('dogIn', 'dog', [-1.8, H, -2.3], p.m, p.yaw[0], p.in, null, more),
    young_in: (p, then, more) => walksIn('puppy', 'puppy', [1.75, H, -2.2], p.y, p.yaw[1], p.to, then, more),
  },
  {
    mother: { who: 'cat', word: 'CAT', hindi: 'बिल्ली', say: { en: 'This is a cat.', hi: 'यह बिल्ली है।' } },
    young: { who: 'kitten', word: 'KITTEN', hindi: 'बिल्ली का बच्चा', say: { en: 'And this is her baby — a kitten.', hi: 'और यह उसका बच्चा — बिल्ली का बच्चा।' } },
    m: [-0.48, H, -1.98], y: [0.7, H, -1.92], close: [0.36, H, -1.92], yaw: [34, -32], in: 1.25, to: 2.1, skips: [3.5, 4.2],
    heart: [0.3, H + 0.82, -1.8], over: [-0.5, 0.62], top: 1.26, face: [-22, 20],
    // The cats sit, and come in jumps.
    mother_in: (p) => hopsIn('catIn', 'cat', [-1.45, H, -2.05], p.m, p.yaw[0], { n: 2, each: 0.45, high: 0.3 }, null, { cat: { look: p.face[0], tail: 1 } }),
    young_in: (p, then) => hopsIn('kitten', 'kitten', [1.55, H, -2.0], p.y, p.yaw[1], { n: 3, t0: 0.4, each: 0.56, high: 0.24 }, then,
      { cat: { look: p.face[1], tail: -1, happy: NUZZLE + 0.2, toLook: -8, toTip: 14 } }),
  },
  {
    mother: { who: 'hen', word: 'HEN', hindi: 'मुर्गी', say: { en: 'This is a hen.', hi: 'यह मुर्गी है।' } },
    young: { who: 'chick', word: 'CHICK', hindi: 'चूज़ा', say: { en: 'And this is her baby — a chick.', hi: 'और यह उसका बच्चा — चूज़ा।' } },
    m: [-0.5, H, -2.0], y: [0.74, H, -1.88], close: [0.66, H, -1.86], yaw: [68, -62], in: 1.4, to: 2.2, skips: [3.5, 4.2],
    heart: [0.5, H + 0.76, -1.8], over: [-0.46, 0.62], top: 1.33, bow: 12,
    mother_in: (p, more) => walksIn('henIn', 'hen', [-1.6, H, -2.1], p.m, p.yaw[0], p.in, null, more),
    // The chick comes in five little hops, none higher than its own feet are long.
    young_in: (p, then, more) => hopsIn('chick', 'chick', [1.5, H, -2.0], p.y, p.yaw[1], { n: 5, each: 0.37, high: 0.07 }, then, more),
  },
];

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add } = stepsFor(LESSON, tables, old);
const objects = [];
const ids = (things) => things.map((one) => one.id);

/* ---- Step 1: hello. The five families as a class is photographed: two on a step at the back of the lawn, three in front of it; each mother's young one pops up beside her. ---- */
const HELLO = {
  say: { en: 'Hello kids! Every animal has a baby. Let us see whose baby is whose.', hi: 'नमस्ते बच्चो! हर जानवर का एक बच्चा होता है। चलो देखें किसका बच्चा कौन है।' },
  // The step the back row is on: an oval like the lawn, standing on it at the back, so much higher than it.
  step: { z: -4.15, wide: 2.5, deep: 0.8, high: H + 0.75, back: 0.36 },
  // How far off the middle of the front row is; its ends curve back as the step's do.
  front: -2.4,
  /*
   * The families in the order the lesson meets them, read as a page is: the
   * back row from the child's left, then the front row. `x` is where across
   * the middle of each is, and the two numbers how tall the mother and her
   * young one are drawn here, in metres: ten have to be seen at once, each
   * pair clear of the next, and the small animals stand in front.
   */
  pairs: [
    { row: 'back', x: -1.0, mother: ['cow', 1.2], young: ['calf', 0.73] },
    { row: 'back', x: 1.25, mother: ['sheep', 1.0], young: ['lamb', 0.6] },
    { row: 'front', x: -1.3, mother: ['dog', 0.57], young: ['puppy', 0.34] },
    { row: 'front', x: 0.02, mother: ['cat', 0.62], young: ['kitten', 0.38] },
    // The hen puts her head forward as she looks about: her chick stands a little further from her.
    { row: 'front', x: 1.34, mother: ['hen', 0.6], young: ['chick', 0.31], gap: 0.26 },
  ],
  // The room between a mother and her young one, and how far each is turned from facing the child, towards the other.
  gap: 0.1, turn: 30,
  // "Every animal has a baby": one after another they pop up, and at "whose baby is whose" each gives a skip.
  pop: 2.0, each: 0.4, skip: 5.6,
  title: { word: 'ANIMAL BABIES', hindi: 'जानवरों के बच्चे', widest: 400 },
};
const helloStep = {
  id: 'helloStep', build: 'lawnstand', contact: false, position: at(0, 0, HELLO.step.z),
  params: { wide: HELLO.step.wide, deep: HELLO.step.deep, high: HELLO.step.high, color: '#b9e193', side: '#9fd27f', foot: '#97cc79' },
};
/** Where one at `x` across stands in its row: on the step a little back from its rounded front edge, or on the lawn along the same kind of curve. */
const inRow = (row, x) => {
  const s = HELLO.step;
  if (row === 'back') return [round(x), s.high, round(s.z + s.deep * Math.sqrt(1 - (x / s.wide) ** 2) - s.back)];
  return [round(x), H, round(HELLO.front - 0.1 * (x / 1.3) ** 2)];
};
/** How much room across one of the cast takes, `tall` metres tall and turned `HELLO.turn` from facing the child. */
const acrossOf = (who, tall) => {
  const c = CAST[who];
  if (c.build) return tall * 0.6;
  const m = library[c.model];
  const k = tall / m.height;
  return m.depth * k * (c.long ?? 1) * Math.sin(HELLO.turn * DEG) + m.width * k * Math.cos(HELLO.turn * DEG);
};
const helloAll = [helloStep];
HELLO.pairs.forEach((pair, i) => {
  const [mother, mTall] = pair.mother;
  const [young, yTall] = pair.young;
  const [mWide, yWide] = [acrossOf(mother, mTall), acrossOf(young, yTall)];
  const all = mWide + (pair.gap ?? HELLO.gap) + yWide;

  // The mother on the child's left of the two, turned a little to her young one; she is there from the start.
  const spot = inRow(pair.row, pair.x - all / 2 + mWide / 2);
  const off = CAST[mother].build ? 8 : HELLO.turn;
  const yaw = round(towards(spot[0], spot[2]) + off);
  const kind = CAST[mother].build ? { cat: { look: -off * 0.6, tail: 1 } } : { head: { face: -off * 0.7 } };
  helloAll.push(animal(`hello${cap(mother)}`, mother, { ...resting(mother), path: [{ t: 0, at: spot, yaw, stop: true }, { t: 30, at: spot, yaw, stop: true }] }, { ...kind, size: mTall / CAST[mother].tall }));

  // Her young one beside her, turned a little to her: it pops up in its turn, and skips at the end.
  const here = inRow(pair.row, pair.x + all / 2 - yWide / 2);
  const turn = CAST[young].build ? -8 : -HELLO.turn;
  const facing = round(towards(here[0], here[2]) + turn);
  const t = round(HELLO.pop + i * HELLO.each);
  const face = CAST[young].build ? { cat: { look: -turn * 0.6, tail: -1 } } : { head: { face: -turn * 0.7 } };
  helloAll.push(animal(`hello${cap(young)}`, young, {
    exact: true,
    ...resting(young),
    path: [
      { t: 0, at: here, yaw: facing, size: TINY, stop: true },
      { t, at: here, yaw: facing, size: TINY, stop: true, arc: 0.16 },
      { t: round(t + 0.42), at: here, yaw: facing, size: 1, stop: true },
      ...skips(young, here, facing, [round(HELLO.skip + i * 0.16)]),
      { t: 30, at: here, yaw: facing, size: 1, stop: true },
    ],
  }, { ...face, size: yTall / CAST[young].tall }));
});
{
  // The name of the lesson, over them all.
  const z = -3.9;
  const top = HELLO.step.high + HELLO.pairs[0].mother[1] * 1.06;
  const made = name('Title', HELLO.title.word, HELLO.title.hindi, 'mother', 0.1, lineOver(top, -z), z, 0.4, HELLO.title.widest);
  helloAll.push(...made);
}
objects.push(...helloAll);
add(HELLO.say, 9000, { show: ids(helloAll) });

/* ---- Steps 2-11: a mother comes, and then her young one comes to her. ---- */
for (const pair of PAIRS) {
  const { mother, young } = pair;
  const z = pair.m[2];
  const line = lineOver(H + pair.top, -z);
  const across = namesAcross(pair, -z);
  const cats = Boolean(CAST[mother.who].build);

  // She comes, stops, and turns her face to the child.
  const mIn = pair.mother_in(pair, { head: { turns: [[pair.face?.[0] ?? 0, 0, pair.in + 0.1, pair.in + 0.7]] } });
  const mName = name(cap(mother.who), mother.word, mother.hindi, 'mother', across[0], line, z, round(pair.in + 0.1));
  add(mother.say, 6500, { show: [mIn.id, ...ids(mName)] });

  // In her young one's step the mother is where she stopped, and has been for as long as that step went on. She looks
  // at the child still; as her young one reaches her she turns her face to it, and when it goes right up to her she lowers her head.
  const been = steps[steps.length - 1].duration / 1000 - pair.in;
  const bent = pair.bow ? { pitch: pair.bow } : {};
  const mThere = animal(mother.who, mother.who, {
    exact: true,
    ...resting(mother.who, been),
    path: [
      { t: 0, at: pair.m, yaw: pair.yaw[0], stop: true },
      { t: round(NUZZLE + 0.1), at: pair.m, yaw: pair.yaw[0], stop: true },
      { t: round(NUZZLE + 0.6), at: pair.m, yaw: pair.yaw[0], ...bent, stop: true },
      { t: 30, at: pair.m, yaw: pair.yaw[0], ...bent, stop: true },
    ],
  }, cats
    ? { cat: { look: pair.face[0], tail: 1, happy: NUZZLE + 0.2, toLook: 10, toTip: -12 } }
    : { head: { face: pair.face?.[0] ?? 0, turns: [[-(pair.face?.[0] ?? 0), 0, pair.to - 0.5, pair.to + 0.2], [0, pair.down ?? 0, NUZZLE + 0.1, NUZZLE + 0.7]] } });
  const mKept = name(`${cap(mother.who)}Kept`, mother.word, mother.hindi, 'mother', across[0], line, z);
  // The young one looks at the child as it comes and while it skips, and at its mother when it goes right up to her.
  const yIn = pair.young_in(pair, thenNuzzles(young.who, pair.y, pair.close, pair.yaw[1], pair.skips, NUZZLE),
    { head: { face: pair.face?.[1] ?? 0, turns: [[-(pair.face?.[1] ?? 0) * 0.7, 0, NUZZLE, NUZZLE + 0.5]] } });
  const yName = name(cap(young.who), young.word, young.hindi, 'young', across[1], line, z, round(pair.to + 0.1));
  const love = hearts(`love${cap(young.who)}`, pair.heart, round(NUZZLE + 0.5), line - metres(NAME.gap + NAME.card, -z));
  add(young.say, 7500, { show: [mThere.id, yIn.id, ...ids(mKept), ...ids(yName), love.id] });

  objects.push(mIn, ...mName, mThere, ...mKept, yIn, ...yName, love);
}

// The voice was recorded for these lines: nothing about them may change, and no step may be shorter.
if (old) {
  if (old.steps.length !== steps.length) throw new Error(`${steps.length} steps, where the voice has ${old.steps.length}`);
  for (const [i, step] of steps.entries()) {
    const was = old.steps[i];
    if (JSON.stringify(was.script) !== JSON.stringify(step.script) || was.audio !== step.audio) throw new Error(`step ${i + 1} does not say what its clip says`);
    if (step.duration < was.duration) throw new Error(`step ${i + 1} is shorter than it was`);
  }
}

/** The triangles of the models a step shows, and of all the lesson places. */
const trianglesOf = (things) => things.reduce((sum, one) => sum + (library[one.model]?.triangles ?? 0), 0);
const shown = steps.map((step) => trianglesOf(step.show.map((id) => objects.find((one) => one.id === id))));
const fullest = Math.max(...shown);
const fullestPair = Math.max(...shown.slice(1));
const thousands = (n) => `${Math.round(n / 1000)},000`;

/**
 * What the checker may count. It adds up every object of every step as if
 * all were shown at once, and nearly twice over because the page has sun
 * shadows.
 */
const BUDGET = {
  triangles: 230000,
  why:
    'The checker counts everything the lesson places as if it were all shown at once, and nearly twice over because the page has sun shadows: ' +
    `about ${thousands(trianglesOf(objects))} triangles of animal models, where each mother is placed three times (in the hello picture, coming in, and waiting while her young one comes) and each young one twice. ` +
    `A step shows far less. The hello picture, the fullest, has the five mothers and their five young ones: about ${thousands(fullest)} triangles of models, ${thousands(fullest * 2)} with their shadows, and the two cats and the lawn a few thousand more. ` +
    `A pair step has one mother and her young one: about ${thousands(fullestPair)} at most, ${thousands(fullestPair * 2)} with their shadows.`,
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Animals and their young ones on a plain pale page: one round of soft sky blue, and in front of the child a low oval lawn. "Hello kids!" first, with all five families as a class is photographed: the cow and the sheep on a step at the back of the lawn, the dog, the cat and the hen in a row in front of it, and at "every animal has a baby" each one\'s young one pops up beside her. ' +
    'Then each mother comes onto the lawn and stops close in front of the child, about half as tall as the picture, turns her face to them, and her name comes down over her (COW); in the next step her young one comes to her from the right, its own name over it on the same line and the same size (CALF). ' +
    'It skips, goes right up to her, she turns her head to it and lowers it, and three tiny hearts go up from between their noses and fade, well under the names. ' +
    'Cow and calf (the cow is the calf\'s own smooth model drawn big, longer in the body and smaller in the head), sheep and lamb, dog and puppy, cat and kitten (made of simple shapes for this lesson: round, ginger, with ears, whiskers and a striped tail; `softcat`), hen and chick. ' +
    'The cow, the calf and the chick have no walk of their own: the cow grows up out of the lawn, the calf and the chick come skipping; the cats come in jumps. Tails swing and ears flick by `sway`, and heads turn by `nod`, in app/src/behaviours/perform.js. ' +
    'Covers the sheet\'s LKG EVS "Animals and their young ones". The voice is kept word for word. When each thing moves is written in tools/build/youngones.js: change it there.',
  budget: BUDGET,
  objects,
  steps,
};
console.log(`placed ${trianglesOf(objects)} triangles of models in all; the fullest step shows ${fullest}`);
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
