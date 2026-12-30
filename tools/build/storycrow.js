#!/usr/bin/env node
/**
 * The Thirsty Crow (प्यासा कौआ), told as a picture book: one plain warm page,
 * a crow, a clay pot cut open so the water inside is seen, and a few pebbles.
 *
 *   node tools/build/storycrow.js    rewrites app/stages/pyasakaua.json
 *                                    and app/lessons/eng-lkg-story-thirsty-crow.json
 *
 * THE STORY PATTERN (first used here; copy it for the next stories):
 *
 *   1. Step 1 greets ("Hello kids! Let us hear a story…") under the story's
 *      title in solid letters, with its Hindi under it, and the hero already
 *      there, alive (the crow stands on a rock and flutters hello).
 *   2. Then ONE BEAT OF THE STORY PER STEP: two or three short sentences a
 *      four-year-old can follow. Beside the scene stands the beat's KEY WORD
 *      in solid letters (HOT, CROW, POT, WATER, PEBBLES …) with its Hindi
 *      under it, and the scene ACTS the beat while the voice tells it:
 *      the crow really flies about looking for water, really lands on the
 *      pot, really drops the pebbles in, and the water really comes up.
 *   3. The last step is the MORAL, said simply, with the story's end in view.
 *
 *   The things that move are written here as a score, in seconds from the
 *   start of their step: where the crow is (`perform`, read by
 *   app/src/behaviours/perform.js), what it does with its body there (its own
 *   params: bow, nod, flap, carry …), the pebble that leaves the pile and the
 *   one that falls into the pot on the same beat, and the pot's water rising
 *   as each goes under (app/src/builders/storycrow.js). One object per step
 *   for anything that does something different on that step (crow1 … crow11),
 *   because a part replays from its first second each time its step comes
 *   round. If a recorded line runs slower or faster, move the beat, not the
 *   words; `npm run content:timing` lengthens a step to its clip.
 *
 *   Languages: the story is told in each language (English and Hindi here,
 *   Marathi and Odia from raw/translations/, keyed by the English line).
 *
 * WHAT THE CHILD MUST SEE is one thing: each pebble that goes in makes the
 * water come up a little, until the crow can drink. In a real pot that happens
 * out of sight (the story was first told in a village yard, with a real pot a
 * step from the child: the water could not be seen at all on the teacher's
 * screen, and the crow was a small dark shape among houses). So this is a
 * picture book: the page is one soft colour with nothing on it; the pot is cut
 * in half from top to bottom and seen from the side, so the bright blue water,
 * the top of it, the pebbles on the bottom and the crow's beak above are all
 * in one picture; the crow is as tall as a child's arm, and the pebbles as big
 * as its head. A patch of pale cracked earth is the ground ("the ground was
 * dry") and a sun with rays is the hot day.
 *
 * The sheet asked for: LKG English "Story: The Thirsty Crow", LKG Hindi
 * "कहानी: प्यासा कौआ", UKG Hindi "कहानी: प्यासा कौआ (Story)".
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-story-thirsty-crow';
const STAGE = 'pyasakaua';

const round = (v) => Number(v.toFixed(3));
const DEG = Math.PI / 180;

/* -------------------------------------------------------- the page -- */

/**
 * The picture is laid out for the teacher's screen and is the same picture in
 * a headset: the child stands at the middle (`start`, eyes 1.25 m up) and
 * everything is two metres in front, on a low patch of ground, within a turn
 * of the eyes: nothing to look round for.
 */
const PAGE = '#ffe8c6';
/** The patch of dry ground: its middle, half its width and depth, and how high its top is. */
const GROUND = { x: 0.1, z: -2.3, wide: 2.05, deep: 0.95, top: 0.36 };
/** The pot: where its foot stands on the ground, and how tall it is. */
const POT = { x: -0.2, z: -1.9, size: 1.1 };
/** The crow, and the pebbles: how tall, how big. */
const SIZE = 0.75;
const STONE = 0.16;
/** The pile of pebbles, on the ground to the right of the pot. */
const PILE = { x: 1.12, z: -1.84 };
/** The rock the crow stands on before it finds the pot. */
const ROCK = { x: -0.05, z: -1.8, high: 0.3, wide: 0.78 };

const stage = {
  id: STAGE,
  _comment:
    'The page the story of the thirsty crow is told on (tools/build/storycrow.js): one soft warm colour all round, overhead and underfoot, and on it a low patch of pale cracked earth, two metres in front of the child. ' +
    'The lesson stands a crow, a clay pot cut open, a pile of pebbles and a sun on it. It was a dry village yard, where the pot was a small thing at the bottom of the picture among houses, a dead tree and a hand pump, and the water in it could not be seen. ' +
    'WRITTEN BY tools/build/storycrow.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-4 9 7', color: '#fff4e2', intensity: 2.1,
    _comment: 'To the left of the child and behind them: the cut face of the pot and the side of the crow are in the light, and their shadows fall back and to the right on the ground.',
  },
  light: { sky: '#fff7ec', ground: '#ffd9a8', intensity: 0.38 },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: '0 0 -2.2', contact: 0.3, _comment: 'Tight round the patch of ground: the shadows of the pot and the crow are sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#8a4a1c', strength: 0 },
      _comment: 'No shadows on the page itself: a crow in the air threw one on to the plain colour beyond the ground, a stain hanging in mid-air. The ground takes its own.' },
    {
      id: 'dryGround', build: 'dryground', position: at(GROUND.x, 0, GROUND.z), contact: false, castShadow: false,
      params: { wide: GROUND.wide, deep: GROUND.deep, high: GROUND.top, seed: 3 },
      _comment: 'Pale baked earth, cracked into plates: "the ground was dry". Its top is 0.36 m up, so the pot stands whole above the teacher\'s bar.',
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/* ---------------------------------------------------------- the words -- */

/**
 * Where a word stands: up on the left of the page, beside the crow's head and
 * clear of it, of the pot and of the sun; the title and the moral, which are
 * long, across the top. `y` is the foot of the solid letters, `most` the
 * tallest they may be and `widest` the widest the word; the Hindi is written
 * under them in the same dark ink, with a clear gap and no card behind it
 * (`hindi` is the foot of its line and `card` the line's height): on a plain
 * page a card is one more box to look at. कौआ is wide for its two letters and
 * is drawn smaller to fit its line, so its line is taller (WIDE), about the
 * same middle, and it comes out as tall as the others. Every word is the same: upright,
 * still, facing the child, touching nothing, with no glow behind it.
 */
const LEFT = { x: -1.42, y: 2.1, z: -2.6, most: 0.3, widest: 1.55, hindi: 1.62, card: 0.38 };
const WIDE = { ...LEFT, hindi: 1.57, card: 0.48 };
const TOP = { ...LEFT, x: 0, widest: 2.9 };
const MORAL = { ...LEFT, x: -0.42, widest: 2.75 };

/**
 * The beats of the story: what the voice says (the recorded lines, word for
 * word), and the one word that stands on the page with it. A beat that goes
 * on with the same thing has the same word (the pebbles for two steps).
 */
const INK = '#2a2d45';
const BEATS = {
  hello: {
    key: 'Title', word: 'THIRSTY CROW', hindi: 'प्यासा कौआ', ink: INK, where: TOP,
    say: { en: 'Hello kids! Let us hear a story. It is called The Thirsty Crow.', hi: 'नमस्ते बच्चो! आओ, एक कहानी सुनें। इसका नाम है प्यासा कौआ।' },
  },
  hot: {
    key: 'Hot', word: 'HOT', hindi: 'गर्मी', ink: '#e0452b',
    say: { en: 'It was a hot summer day. The sun was very hot, and the ground was dry.', hi: 'गर्मी का दिन था। सूरज बहुत तेज़ था, और ज़मीन सूखी थी।' },
  },
  thirsty: {
    key: 'Crow', word: 'CROW', hindi: 'कौआ', ink: INK, where: WIDE,
    say: { en: 'A crow was very thirsty. He flew here and there, looking for water.', hi: 'एक कौआ बहुत प्यासा था। वह पानी ढूँढ़ते हुए इधर-उधर उड़ा।' },
  },
  pot: {
    key: 'Pot', word: 'POT', hindi: 'घड़ा', ink: '#b5522a',
    say: { en: 'At last, he saw a pot of water. He flew down and sat on the pot.', hi: 'आख़िर में उसे पानी का एक घड़ा दिखा। वह उड़कर घड़े पर बैठ गया।' },
  },
  low: {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#1976d2',
    say: { en: 'But the water was low, at the bottom of the pot. His beak could not reach it.', hi: 'पर पानी बहुत नीचे, घड़े की तली में था। उसकी चोंच पानी तक नहीं पहुँची।' },
  },
  think: {
    key: 'Pebbles', word: 'PEBBLES', hindi: 'कंकड़', ink: '#69707c',
    say: { en: 'The crow did not give up. He thought and thought. Then he saw some pebbles.', hi: 'कौए ने हार नहीं मानी। उसने सोचा और सोचा। फिर उसे कुछ कंकड़ दिखे।' },
  },
  drop: {
    key: 'Pebbles', word: 'PEBBLES', hindi: 'कंकड़', ink: '#69707c',
    say: { en: 'He picked up a pebble and dropped it into the pot. Plop! Then another, and another.', hi: 'उसने एक कंकड़ उठाया और घड़े में डाल दिया। छपाक! फिर एक और, और एक और।' },
  },
  up: {
    key: 'Up', word: 'UP', hindi: 'ऊपर', ink: '#1976d2',
    say: { en: 'Plop, plop, plop! Slowly, the water came up, up, up!', hi: 'छपाक, छपाक, छपाक! धीरे-धीरे पानी ऊपर, ऊपर, ऊपर आ गया!' },
  },
  drink: {
    key: 'Water', word: 'WATER', hindi: 'पानी', ink: '#1976d2',
    say: { en: 'Now the water was at the top. The crow drank the cool water.', hi: 'अब पानी ऊपर आ गया था। कौए ने ठंडा पानी पिया।' },
  },
  happy: {
    key: 'Happy', word: 'HAPPY', hindi: 'खुश', ink: '#e8791a',
    say: { en: 'The crow was happy. Caw, caw! He flew away.', hi: 'कौआ खुश हो गया। काँव, काँव! वह उड़ गया।' },
  },
  moral: {
    key: 'Moral', word: 'NEVER GIVE UP', hindi: 'हार मत मानो', ink: INK, where: MORAL,
    say: { en: 'Think and try. Never give up! Where there is a will, there is a way.', hi: 'सोचो और कोशिश करो। कभी हार मत मानो! जहाँ चाह, वहाँ राह।' },
  },
};

/** How long each step stays up, in ms; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8500, hot: 8000, thirsty: 12000, pot: 9000, low: 10000, think: 10000, drop: 11000, up: 9500, drink: 9500, happy: 9000, moral: 10000 };

const font = await loadFont();
const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/* the words, made */

const made = new Map();
/** The two (or more) objects of a beat's word: made once, and shown by every step that has that word. */
function word(beat) {
  if (made.has(beat.key)) return made.get(beat.key);
  const where = beat.where ?? LEFT;
  // The letters have no space among them, so a name of several words is as many sets of letters side by side on one line.
  const parts = beat.word.split(' ');
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1); // metres wide for each metre of height
  const GAP = 0.42;
  const perMetre = parts.reduce((sum, text) => sum + wide(text), 0) + GAP * (parts.length - 1);
  const height = Math.min(where.most, Math.floor((where.widest / perMetre) * 100) / 100);
  let left = where.x - (perMetre * height) / 2;
  const letters = parts.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: parts.length > 1 ? `word${beat.key}${i + 1}` : `word${beat.key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: round(Math.max(0.035, height * 0.15)), drop: 0, color: beat.ink, float: false, shadow: false, halo: 0, spacing: SPACING },
      position: at(round(middle), where.y, where.z),
    };
  });
  const all = [
    ...letters,
    {
      id: `hindi${beat.key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: beat.hindi, height: where.card, ink: INK, bare: true },
      position: at(where.x, where.hindi, where.z),
    },
  ];
  objects.push(...all);
  made.set(beat.key, ids(all));
  return made.get(beat.key);
}

/* ------------------------------------------------------- the crow's part -- */

/**
 * The crow's own measures, in crow-heights: where it tips on its legs, where
 * its head nods, where a pebble in its beak is, and how far a full bow tips
 * it. They are app/src/builders/storycrow.js's (HIP, NECK, TIP, BOW): keep
 * them in step, or the pebble it lets go will not be where the pot's begins
 * to fall.
 */
const BODY = { hip: [0.3, -0.02], neck: [0.66, 0.1], held: [0.763, 0.52], bow: 85 };

/** Where the pebble in its beak is when the crow stands at `feet`, turned `yaw`, bowed `bow` (0 to 1) with its head nodded `nod` degrees. */
function beakAt(feet, yaw, bow = 0, nod = 0) {
  const turn = (y, z, a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  let [y, z] = turn(BODY.held[0] - BODY.neck[0], BODY.held[1] - BODY.neck[1], nod * DEG);
  [y, z] = turn(y + BODY.neck[0] - BODY.hip[0], z + BODY.neck[1] - BODY.hip[1], bow * BODY.bow * DEG);
  y += BODY.hip[0]; z += BODY.hip[1];
  return [round(feet[0] + z * SIZE * Math.sin(yaw * DEG)), round(feet[1] + y * SIZE), round(feet[2] + z * SIZE * Math.cos(yaw * DEG))];
}

const FLOOR = GROUND.top;
/** Where the crow stands on the pot: on the right of its lip, facing in over the mouth (it faces the child's left: -90). */
const RIM = [round(POT.x + 0.345 * POT.size), round(FLOOR + POT.size), round(POT.z - 0.07)];
const IN = -89, OUT = 89;
/** How it is bent to pick a pebble off the pile, to let one go over the mouth, and to reach down for the water. */
const PICK = { bow: 0.6, nod: 14 };
const DROP = { bow: 0.6, nod: 30 };
const DIP = { bow: 1, nod: 8 };
/** Where it stands at the pile: so that its beak, bent to pick, is over the pile's middle. */
const ATPILE = [round(PILE.x - beakAt([0, 0, 0], 90, PICK.bow, PICK.nod)[0]), FLOOR, PILE.z];
/** Where the pebble is as it is let go, from the pot's own middle and lip. */
const LETGO = beakAt(RIM, -90, DROP.bow, DROP.nod);
const FROM = { fromX: round(LETGO[0] - POT.x), fromY: round(LETGO[1] - FLOOR - POT.size), fromZ: round(LETGO[2] - POT.z) };
const SIPX = round(beakAt(RIM, -90, DIP.bow, DIP.nod)[0] - POT.x);
/** On the rock, and on the ground to the right and to the left of it, and beside the pot. */
const ONROCK = [ROCK.x, round(FLOOR + ROCK.high), ROCK.z];
const RIGHT = [1.05, FLOOR, -1.95];
const FARLEFT = [-0.95, FLOOR, -1.95];
const BESIDE = [0.82, FLOOR, -1.85];

/**
 * A crow's part in one step, written a move at a time. Where it is goes to
 * `perform` as a path; what it does with its body there goes to the crow
 * itself (`kauwa`) as times: `bow`, `nod` and `turn` are [second, how much]
 * to pass through, `flap`, `pant`, `joy` and `carry` are [from, to], and
 * `caw`, `idea` and `sip` are seconds.
 */
function part(first, yaw) {
  const places = [{ t: 0, at: first, yaw, stop: true }];
  const acts = { bow: [], nod: [], turn: [], flap: [], pant: [], joy: [], carry: [], caw: [], idea: [], sip: [] };
  const self = {
    places, acts,
    /** Stay as it is until second `t`. */
    hold(t) {
      const last = places[places.length - 1];
      if (t > last.t + 0.001) places.push({ t: round(t), at: last.at, ...(last.yaw === undefined ? {} : { yaw: last.yaw }), stop: true });
      return self;
    },
    /** Be at `where` at second `t`, turned `yaw` (left out: the way it is going); `arc` is how high the hop there rises; `on`: it does not stop there. */
    go(t, where, yaw, arc = 0, on = false) {
      if (arc) places[places.length - 1].arc = arc;
      places.push({ t: round(t), at: where, ...(yaw === undefined ? {} : { yaw }), ...(on ? {} : { stop: true }) });
      return self;
    },
    /** Shake its head: no. */
    shake(t) {
      acts.turn.push([t, 0], [t + 0.2, 32], [t + 0.42, -32], [t + 0.64, 22], [t + 0.8, 0]);
      return self;
    },
  };
  return self;
}

const keys = (pairs) => [...pairs].sort((a, b) => a[0] - b[0]).map(([t, v]) => `${round(t)}:${round(v)}`).join(' ');
const spans = (pairs) => pairs.map(([a, b]) => `${round(a)}-${round(b)}`).join(' ');

/** The crow of one step, from its part. */
function crow(id, { places, acts }) {
  const params = { size: SIZE, stone: STONE, seed: 3 };
  for (const name of ['bow', 'nod', 'turn']) if (acts[name].length) params[name] = keys(acts[name]);
  for (const name of ['flap', 'pant', 'joy', 'carry']) if (acts[name].length) params[name] = spans(acts[name]);
  for (const name of ['caw', 'idea', 'sip']) if (acts[name].length) params[name] = acts[name].map(round).join(' ');
  return { id, build: 'kauwa', contact: false, params, position: at(...places[0].at), perform: { path: places } };
}

/**
 * One trip for one pebble, starting at second `T` on the lip of the pot: turn
 * to the pile, flutter down to it, bend and pick a pebble up, turn, flutter
 * back up, lean over the mouth and let it go; watch it land; straighten up.
 * Returns the second the pebble is picked and the second it is let go: the
 * pile loses one at the first, the pot's pebble starts to fall at the second,
 * and between them it is in the beak. It is in the water 0.34 s after that.
 */
const TRIP = 2.95;
function trip(one, T) {
  const { acts } = one;
  one.hold(T);
  one.go(T + 0.25, RIM, OUT);
  one.go(T + 0.75, ATPILE, OUT, 0.06);
  acts.flap.push([T + 0.2, T + 0.75]);
  const pick = T + 1.0;
  acts.bow.push([T + 0.8, 0], [pick, PICK.bow], [T + 1.1, PICK.bow], [T + 1.3, 0]);
  acts.nod.push([T + 0.8, 0], [pick, PICK.nod], [T + 1.1, PICK.nod], [T + 1.3, 0]);
  one.hold(T + 1.3);
  one.go(T + 1.5, ATPILE, IN);
  one.go(T + 2.05, RIM, IN, 0.1);
  acts.flap.push([T + 1.45, T + 2.05]);
  const letGo = T + 2.4;
  lean(one, T + 2.1, T + 2.7);
  acts.carry.push([pick, letGo]);
  return { pick, letGo };
}
/** Lean over the mouth of the pot from second `from`, and straighten up after second `to`. */
function lean({ acts }, from, to) {
  acts.bow.push([from, 0], [from + 0.25, DROP.bow], [to, DROP.bow], [to + 0.25, 0]);
  acts.nod.push([from, 0], [from + 0.25, DROP.nod], [to, DROP.nod], [to + 0.25, 0]);
}

/* ------------------------------------------------- the things of the story -- */

/** How high the water stands at first (of the pot's height), and how much each pebble lifts it. Six bring it to the neck. */
const WATER = { low: 0.36, rise: 0.09 };
const FULL = round(WATER.low + 6 * WATER.rise);

/** The pot as it is on a step. */
const pot = (id, more = {}) => ({
  id, build: 'cutpot', contact: false,
  params: { size: POT.size, level: WATER.low, rise: WATER.rise, stone: STONE, ...more },
  position: at(POT.x, FLOOR, POT.z),
});
/** The pile as it is on a step: `count` pebbles in it. */
const pile = (id, count, more = {}) => ({
  id, build: 'pebblepile', contact: false,
  params: { count, stone: STONE, ...more },
  position: at(PILE.x, FLOOR, PILE.z),
});
const seconds = (list) => list.map(round).join(' ');

const rock = { id: 'rock', build: 'perchrock', contact: false, params: { high: ROCK.high, wide: ROCK.wide }, position: at(ROCK.x, FLOOR, ROCK.z) };
/** The sun of the hot day: big and beating down when the story speaks of it, small in its corner after. */
const sunBig = { id: 'sunBig', build: 'hotsun', contact: false, castShadow: false, params: { size: 0.56, beat: '0.2-30' }, position: '1.78 2.02 -2.8' };
const sun = { id: 'sun', build: 'hotsun', contact: false, castShadow: false, params: { size: 0.4 }, position: '2.35 2.35 -2.8' };
const potLow = pot('potLow');
const pileFull = pile('pileFull', 8);
objects.push(rock, sunBig, sun, potLow, pileFull);

/* 1. Hello: the crow on its rock, fluttering hello, under the story's name. */
const c1 = part(ONROCK, 28);
c1.acts.joy.push([0.5, 2.0], [5.8, 7.0]);
c1.acts.turn.push([2.4, 0], [3.0, -28], [3.9, -28], [4.5, 24], [5.3, 24], [5.7, 0]);
const crow1 = crow('crow1', c1);
objects.push(crow1);
step(BEATS.hello.say, LENGTH.hello, { show: [...word(BEATS.hello), crow1.id, rock.id] });

/* 2. Hot: the sun swells and beats down; the crow looks up at it, beak open, panting, and drops of sweat fly off. */
const c2 = part(ONROCK, 62);
c2.acts.pant.push([0.5, 30]);
c2.acts.nod.push([0.9, 0], [1.5, -24], [3.4, -24], [4.1, 0]);
const crow2 = crow('crow2', c2);
objects.push(crow2);
step(BEATS.hot.say, LENGTH.hot, { show: [...word(BEATS.hot), crow2.id, rock.id, sunBig.id] });

/* 3. Thirsty: off the rock; down to the dry ground on the right (nothing), over to the left (nothing), and back, panting. */
const peck = (one, t) => {
  one.acts.bow.push([t, 0], [t + 0.3, 0.72], [t + 0.7, 0.72], [t + 1.0, 0]);
  one.shake(t + 1.05);
};
const c3 = part(ONROCK, 62);
c3.acts.pant.push([-1, 1.0], [10.0, 30]);
c3.hold(1.2).go(2.3, RIGHT, OUT, 0.3);
c3.acts.flap.push([1.15, 2.3]);
peck(c3, 2.55);
c3.hold(4.45).go(4.75, RIGHT, IN).go(6.15, FARLEFT, IN, 0.5);
c3.acts.flap.push([4.8, 6.15]);
peck(c3, 6.4);
c3.hold(8.3).go(8.6, FARLEFT, OUT).go(9.8, ONROCK, 62, 0.35);
c3.acts.flap.push([8.65, 9.8]);
const crow3 = crow('crow3', c3);
objects.push(crow3);
step(BEATS.thirsty.say, LENGTH.thirsty, { show: [...word(BEATS.thirsty), crow3.id, rock.id, sun.id] });

/* 4. The pot: there it is. He hangs in the air looking at it, flies down, sits on its lip and peeps in. */
const c4 = part([0.82, 1.08, RIM[2]], IN);
c4.go(2.5, [0.64, 1.4, RIM[2]], IN).go(3.9, RIM, IN, 0.12);
c4.acts.flap.push([-1, 3.9]);
c4.acts.bow.push([4.5, 0], [5.0, 0.5], [6.3, 0.5], [6.8, 0]);
c4.acts.joy.push([7.1, 8.4]);
const crow4 = crow('crow4', c4);
objects.push(crow4);
step(BEATS.pot.say, LENGTH.pot, { show: [...word(BEATS.pot), crow4.id, potLow.id, pileFull.id, sun.id] });

/* 5. The water is low: its top catches the light. He reaches down as far as he can, twice, and his beak stops far above it. */
const reach = (one, t) => {
  one.acts.bow.push([t, 0], [t + 0.5, 1], [t + 1.8, 1], [t + 2.3, 0]);
  one.acts.nod.push([t + 0.5, 0], [t + 0.85, 18], [t + 1.15, 4], [t + 1.5, 18], [t + 1.8, 0]);
};
const c5 = part(RIM, IN);
reach(c5, 1.6);
reach(c5, 4.9);
c5.shake(7.4);
c5.acts.pant.push([8.3, 30]);
const crow5 = crow('crow5', c5);
const potLook = pot('potLook', { shine: '0.5-4.4' });
objects.push(crow5, potLook);
step(BEATS.low.say, LENGTH.low, { show: [...word(BEATS.low), crow5.id, potLook.id, pileFull.id, sun.id] });

/* 6. He thinks, looking up and this way and that; an idea; he turns and sees the pebbles, which give a hop. */
const c6 = part(RIM, IN);
c6.acts.turn.push([0.8, 0], [1.4, 40], [2.2, 40], [2.8, -35], [3.6, -35], [4.1, 0]);
c6.acts.nod.push([0.8, 0], [1.4, -18], [3.6, -18], [4.1, 0], [5.5, 0], [5.9, 24], [8.2, 24], [8.6, 0]);
c6.acts.idea.push(4.2);
c6.hold(4.9).go(5.4, RIM, 72);
c6.acts.joy.push([8.6, 9.7]);
const crow6 = crow('crow6', c6);
const pileSeen = pile('pileSeen', 8, { wink: '5.8 7.3' });
objects.push(crow6, pileSeen);
step(BEATS.think.say, LENGTH.think, { show: [...word(BEATS.think), crow6.id, potLow.id, pileSeen.id, sun.id] });

/* 7. One pebble at a time: three trips. Each pebble falls in, sinks and lies on the bottom, and the water comes up. */
const c7 = part(RIM, 72);
const first = [0.75, 0.75 + TRIP, 0.75 + 2 * TRIP].map((T) => trip(c7, T));
const crow7 = crow('crow7', c7);
const potDrop = pot('potDrop', { drops: seconds(first.map((one) => one.letGo)), ...FROM, mark: WATER.low });
const pileDrop = pile('pileDrop', 8, { gone: seconds(first.map((one) => one.pick)) });
objects.push(crow7, potDrop, pileDrop);
step(BEATS.drop.say, LENGTH.drop, { show: [...word(BEATS.drop), crow7.id, potDrop.id, pileDrop.id, sun.id] });

/* 8. Plop, plop, plop: one is in his beak already and goes in as the voice says it; two more trips; the water is at the top. */
const c8 = part(RIM, IN);
c8.acts.carry.push([-1, 0.55]);
lean(c8, 0.2, 0.9);
const second = [1.2, 1.2 + TRIP].map((T) => trip(c8, T));
c8.acts.joy.push([7.9, 9.2]);
const crow8 = crow('crow8', c8);
const potUp = pot('potUp', {
  level: round(WATER.low + 3 * WATER.rise), had: 3, drops: seconds([0.55, ...second.map((one) => one.letGo)]), ...FROM, mark: WATER.low,
});
const pileUp = pile('pileUp', 4, { gone: seconds(second.map((one) => one.pick)) });
objects.push(crow8, potUp, pileUp);
step(BEATS.up.say, LENGTH.up, { show: [...word(BEATS.up), crow8.id, potUp.id, pileUp.id, sun.id] });

/* 9. He drinks: the beak goes down into the water, he lifts his head to swallow, three times. */
const sipsAt = [2.6, 4.6, 6.6];
const c9 = part(RIM, IN);
for (const s of sipsAt) {
  c9.acts.bow.push([s - 0.45, 0], [s, DIP.bow], [s + 0.5, DIP.bow], [s + 0.85, 0]);
  c9.acts.nod.push([s - 0.45, 0], [s, DIP.nod], [s + 0.5, DIP.nod], [s + 0.85, 0], [s + 1.05, -26], [s + 1.4, -26], [s + 1.54, 0]);
  c9.acts.sip.push(s + 1.0, s + 1.22);
}
c9.acts.joy.push([8.3, 9.4]);
const crow9 = crow('crow9', c9);
const potSip = pot('potSip', { level: FULL, had: 6, sips: seconds(sipsAt.map((s) => s + 0.02)), sipX: SIPX, mark: WATER.low });
const pileLeft = pile('pileLeft', 2);
objects.push(crow9, potSip, pileLeft);
step(BEATS.drink.say, LENGTH.drink, { show: [...word(BEATS.drink), crow9.id, potSip.id, pileLeft.id, sun.id] });

/* 10. Happy: he turns to the child and flutters and caws twice; at "he flew" he lifts off the lip and beats his wings
   just over it, cawing, so that he is there to be seen while HAPPY stands; then away to the right, at the sun's height. */
const c10 = part(RIM, IN);
c10.go(0.5, RIM, -35);
c10.acts.joy.push([0.5, 1.85]);
c10.acts.caw.push(2.0, 2.7);
const over = (up) => [RIM[0], round(RIM[1] + up), RIM[2]];
c10.hold(3.2).go(3.8, over(0.12), -35).go(4.5, over(0.05), -35).go(5.2, over(0.13), -35).go(5.9, over(0.05), -35).go(6.5, [0.42, RIM[1] + 0.1, RIM[2]], -35); // a little to the right, so that his wing clears the word as he turns
c10.acts.caw.push(4.9, 5.7);
c10.go(7.0, [0.6, 1.52, -2.0], 80, 0, true).go(7.8, [1.35, 1.62, -2.2], 80, 0, true).go(8.4, [2.6, 1.8, -2.55], 80, 0, true).go(8.95, [5.6, 2.4, -3.4], 80);
c10.acts.flap.push([3.2, 30]);
const crow10 = crow('crow10', c10);
const potFull = pot('potFull', { level: FULL, had: 6, mark: WATER.low });
objects.push(crow10, potFull);
step(BEATS.happy.say, LENGTH.happy, { show: [...word(BEATS.happy), crow10.id, potFull.id, pileLeft.id, sun.id] });

/* 11. The moral: the full pot, and the crow beside it, glad, nodding yes. */
const c11 = part(BESIDE, -58);
c11.acts.joy.push([0.4, 1.8], [6.6, 8.0]);
c11.acts.caw.push(2.4);
c11.acts.nod.push([3.7, 0], [3.95, 18], [4.2, 0], [4.45, 18], [4.7, 0]);
const crow11 = crow('crow11', c11);
objects.push(crow11);
step(BEATS.moral.say, LENGTH.moral, { show: [...word(BEATS.moral), crow11.id, potFull.id, pileLeft.id, sun.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Thirsty Crow, the first story told in the story pattern (see tools/build/storycrow.js): "Hello kids!" under the title, then one beat of the story a step, each with its key word in solid letters and its Hindi under it, the scene acting it, and the moral last. ' +
    'Told as a picture book on one plain warm page, two metres in front of the child: a crow as tall as a child\'s arm, a patch of cracked dry ground, a sun. The crow pants in the heat, flies down to the ground on one side and the other and finds nothing, ' +
    'then finds a clay pot. The pot is drawn CUT IN HALF and seen from the side, so the water in it is seen: bright blue, low, with a pale line along its top. He reaches down and his beak stops far above it. He thinks, has an idea, sees the pile of pebbles, ' +
    'and carries them one at a time from the pile to the mouth of the pot: each falls in with a splash, sinks, and lies on the bottom where it stays in sight, and the water steps up (a row of pale dashes marks where it stood at first). Six pebbles bring it to the neck; he drinks, ' +
    'caws and flies away. Moral: never give up. Covers the sheet\'s LKG English "Story: The Thirsty Crow" and LKG/UKG Hindi "कहानी: प्यासा कौआ". The crow, the pot, the pebbles, the sun and the ground are built from numbers (app/src/builders/storycrow.js); ' +
    'the crow\'s trips, the pebbles and the water are all on one beat, written in the tool (`trip`).',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${stage.props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
