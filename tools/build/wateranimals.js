#!/usr/bin/env node
/**
 * Lay the water animals lesson out on the sea bed.
 *
 *   node tools/build/wateranimals.js     rewrites app/lessons/eng-nur-water-animals.json
 *
 * The lesson is a dive: "Hello kids!", then ONE animal in front of the child,
 * alone, with its name in the water over it, and the voice says what it is
 * and one thing about it. Ten animals, eleven steps. There is no board: the
 * place is the floor of a shallow sea (app/stages/seabed.json), and the animal
 * is the thing to look at.
 *
 * An animal that swims (fish, turtle, dolphin, whale, seahorse, shark,
 * jellyfish) hangs in the water over the boulder, swimming on the spot; one
 * that lives on the bottom (octopus, crab, starfish) sits on the boulder.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), because
 * the layout and the words are one decision: a step exists for each animal
 * that is named. Marathi and Odia come from raw/translations/, as they do
 * for every lesson. A clip is named after its step
 * (eng-nur-water-animals-s07.mp3), so adding or moving a step means recording
 * again from that step on. Steps 2 to 4 and 6 to 8 say exactly what the old
 * lesson said in those places, so their clips are still right.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { WATER_COLOURS, seabedPlan } from '../../app/src/builders/water-plan.js';
import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

/**
 * The ten animals, in the order the lesson says them. The colour of each
 * name is in water-plan.js.
 *
 * `say` is the line the voice speaks while the animal is the one thing in
 * front of the child: its name, then one thing about it.
 *
 * `long`  how long its longest side is in front of the child, in metres. All
 *         are shown at a size that can be seen from a school bench, so the
 *         fish is far bigger than life and the whale far smaller; but the
 *         whale is still the biggest and is further away, which in a headset
 *         is what makes it huge.
 * `tall`  the most it may stand in height (the name card hangs over it).
 * `sits`  true for an animal that lives on the bottom: it sits on the boulder.
 * `face`  degrees it is turned from the way the model was made, so the child
 *         sees it from the side, a little towards them.
 * `roll`  degrees it is banked towards the child, so a flat animal (a
 *         turtle) shows its back and not its edge.
 * `lean`  degrees it is tipped back, for a flat thing stood up (a starfish).
 *         The jellyfish model was made swimming at a slant; its `roll` and
 *         `lean` stand it up, bell on top and arms hanging, like an umbrella.
 * `swing` degrees it rocks to each side of `face` and the seconds one rock
 *         takes: a living thing does not turn on a turntable.
 * `clip`  the model's own swimming or waving, and how fast to play it.
 * `back`, `up`  metres further from the child than the boulder, and higher
 *         than the others swim.
 */
const ANIMALS = [
  {
    id: 'fish', model: 'realclownfish', word: 'FISH', hindi: 'मछली', long: 2.4, tall: 1.25, face: 68, swing: [24, 8],
    clip: 'swim cycle', clipSpeed: 0.8,
    say: { en: 'This is a fish. The fish swims in the water.', hi: 'यह मछली है। मछली पानी में तैरती है।' },
  },
  {
    id: 'turtle', model: 'realturtle', word: 'TURTLE', hindi: 'कछुआ', long: 2.3, tall: 1.25, face: 62, roll: 24, swing: [22, 9],
    clip: 'Armature|Tortue Anim', clipSpeed: 0.7,
    say: { en: 'This is a turtle. The turtle has a hard shell on its back.', hi: 'यह कछुआ है। कछुए की पीठ पर कड़ा खोल होता है।' },
  },
  {
    id: 'dolphin', model: 'realdolphin', word: 'DOLPHIN', hindi: 'डॉल्फ़िन', long: 3.1, tall: 1.3, face: 68, swing: [22, 9],
    clip: 'Take 001', clipSpeed: 0.7,
    say: { en: 'This is a dolphin. The dolphin is very clever.', hi: 'यह डॉल्फ़िन है। डॉल्फ़िन बहुत समझदार होती है।' },
  },
  {
    id: 'whale', model: 'realwhale', word: 'WHALE', hindi: 'व्हेल', long: 7.6, tall: 3.2, face: 66, swing: [16, 12], back: 4.4, up: -0.75,
    clip: 'Take 001', clipSpeed: 0.6,
    say: { en: 'This is a whale. The whale is the biggest animal of all.', hi: 'यह व्हेल है। व्हेल सबसे बड़ा जानवर है।' },
  },
  {
    id: 'octopus', model: 'realoctopus', word: 'OCTOPUS', hindi: 'ऑक्टोपस', long: 2.0, tall: 1.5, sits: true, face: 0, swing: [28, 9],
    say: { en: 'This is an octopus. It has eight arms.', hi: 'यह ऑक्टोपस है। इसकी आठ भुजाएँ हैं।' },
  },
  {
    id: 'crab', model: 'realcrab', word: 'CRAB', hindi: 'केकड़ा', long: 1.7, tall: 1.4, sits: true, face: 0, swing: [26, 8],
    clip: 'Dance', clipSpeed: 0.6,
    say: { en: 'This is a crab. The crab walks sideways.', hi: 'यह केकड़ा है। केकड़ा टेढ़ा चलता है।' },
  },
  {
    id: 'starfish', model: 'realstarfish', word: 'STARFISH', hindi: 'तारा मछली', long: 1.5, tall: 1.5, sits: true, face: 0, lean: -22, swing: [24, 8],
    say: { en: 'This is a starfish. It looks like a star.', hi: 'यह तारा मछली है। यह तारे जैसी दिखती है।' },
  },
  {
    id: 'seahorse', model: 'realseahorse', word: 'SEAHORSE', hindi: 'समुद्री घोड़ा', long: 1.55, tall: 1.55, face: 90, swing: [26, 8], up: -0.3,
    clip: 'ArmatureAction', clipSpeed: 0.7,
    say: { en: 'This is a seahorse. It looks like a little horse.', hi: 'यह समुद्री घोड़ा है। यह छोटे घोड़े जैसा दिखता है।' },
  },
  {
    id: 'shark', model: 'realshark', word: 'SHARK', hindi: 'शार्क', long: 3.3, tall: 1.3, face: 68, swing: [22, 9],
    clip: 'Swim', clipSpeed: 0.8,
    say: { en: 'This is a shark. The shark has sharp teeth.', hi: 'यह शार्क है। शार्क के दाँत नुकीले होते हैं।' },
  },
  {
    id: 'jellyfish', model: 'realjellyfish', word: 'JELLYFISH', hindi: 'जेलीफ़िश', long: 1.5, tall: 1.5, face: 0, roll: -30, lean: -40, swing: [20, 9], up: -0.25,
    clip: 'Object_0', clipSpeed: 0.8,
    say: { en: 'This is a jellyfish. The jellyfish looks like an umbrella.', hi: 'यह जेलीफ़िश है। जेलीफ़िश छाते जैसी दिखती है।' },
  },
];

/**
 * The step that says hello: the lesson's title in the water, and five of the
 * lesson's own animals round the boulder under it (the light ones), so what
 * the child is about to be shown one by one is first seen together.
 *
 * `at` is where each one is: metres right of the boulder's middle, above the
 * sand, and towards the child.
 */
const HELLO = {
  words: ['WATER', 'ANIMALS'], hindi: 'पानी के जानवर',
  group: [
    { id: 'Fish', model: 'realclownfish', long: 1.15, face: 70, at: [-1.55, 1.75, 0.5], clip: 'swim cycle', clipSpeed: 0.8, swing: [18, 7] },
    { id: 'Turtle', model: 'realturtle', long: 1.5, face: -64, roll: -22, at: [1.55, 1.6, 0.3], clip: 'Armature|Tortue Anim', clipSpeed: 0.7, swing: [16, 9] },
    { id: 'Seahorse', model: 'realseahorse', long: 1.05, face: 90, at: [0, 1.45, 0.2], clip: 'ArmatureAction', clipSpeed: 0.7, swing: [22, 8] },
    { id: 'Crab', model: 'realcrab', long: 0.95, face: 12, at: [-2.15, 0, 1.0], clip: 'Dance', clipSpeed: 0.6 },
    { id: 'Starfish', model: 'realstarfish', long: 0.95, face: -8, lean: -28, at: [2.1, 0, 1.15] },
  ],
  say: { en: 'Hello kids! Today we will learn the names of water animals.', hi: 'नमस्ते बच्चो! आज हम पानी के जानवरों के नाम सीखेंगे।' },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, animal: 7500 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the place has sun shadows. This lesson places ten animals and a group of
 * five more, and shows one. The sea bed also needs more models than the four
 * a place is allowed: see `why`.
 */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'All ten animals and the hello group are placed, but a step shows one of them; the checker counts them all at once, and twice over because the sea bed has light and shadow from the surface. ' +
    'More than four models stand on the sea bed (a boulder, pebbles, three corals, waving weed and so on): a sea floor that is only sand is a desert, ' +
    'and the scattered weed and small coral are one batch each. Together they are about 4 MB.',
};

const plan = seabedPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

/** A word in solid letters at a place in the water. The letters are thick and solid; they drop in from above and then bob a little, as the letters on the letter beach do. */
function letters(id, word, height, x, color) {
  return {
    id, build: 'letter3d', contact: false, castShadow: false,
    params: { char: word, height, depth: 0.24, drop: 3, color, float: true, shadow: false, spacing: SPACING },
    position: at(x, plan.word.y, plan.word.z),
  };
}

/** The Hindi name on a card under the letters. */
function card(key, hindi) {
  return {
    id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: plan.hindi.height, card: '#fff3b0' },
    position: at(plan.stand.x, plan.hindi.y, plan.hindi.z),
    arrive: 'pop',
  };
}

/** A name in the water over the boulder: the word, and its Hindi on a card under it. */
function sign(key, word, hindi, color) {
  return [letters(`word${key}`, word, letterHeight(font, word, plan.word.most, plan.word.widest), plan.stand.x, color), card(key, hindi)];
}

/**
 * The title is two words and the solid letters have no space, so it is two
 * words side by side: as tall as both will fit in the width a name may take,
 * with a gap of a little over half a letter between them.
 */
function title(key, [first, second], hindi, color) {
  // How wide a word is per metre of letter height: the inverse of the height at which it is exactly `unit` wide.
  const unit = 100;
  const wide = (word) => unit / letterHeight(font, word, Infinity, unit);
  const GAP = 0.6;
  const height = Math.min(plan.word.most, Math.floor((plan.word.widest / (wide(first) + GAP + wide(second))) * 100) / 100);
  const all = (wide(first) + GAP + wide(second)) * height;
  return [
    letters(`word${key}A`, first, height, plan.stand.x - all / 2 + (wide(first) * height) / 2, color),
    letters(`word${key}B`, second, height, plan.stand.x + all / 2 - (wide(second) * height) / 2, color),
    card(key, hindi),
  ];
}

const file = lessonFile('eng-nur-water-animals');
const old = JSON.parse(await fs.readFile(file, 'utf8'));

/**
 * One animal, grown or shrunk so its longest side is `long` metres (and it is
 * no taller than `tall`), turned to show its side, with its underside at `y`.
 */
function animal(id, thing, x, y, z) {
  const size = library[thing.model];
  if (!size) throw new Error(`${thing.model} is not in the library`);
  const longest = Math.max(size.width, size.height, size.depth);
  const k = Number(n3(Math.min(thing.long / longest, (thing.tall ?? Infinity) / size.height)));
  const object = {
    id, model: thing.model, contact: false,
    position: at(x, y, z), scale: at(k, k, k),
    rotation: `${thing.lean ?? 0} ${thing.face ?? 0} ${thing.roll ?? 0}`,
    // It is simply there, growing out of nothing in a moment: a fish does not fall into the sea.
    arrive: 'pop',
  };
  if (thing.clip) Object.assign(object, { clip: thing.clip, clipSpeed: thing.clipSpeed ?? 1 });
  // A living thing does not go round on a turntable: it rocks from side to side, and the child sees its side and both its three-quarter views.
  if (thing.swing) object.turn = { swing: thing.swing[0], period: thing.swing[1] };
  return object;
}

/** The animal a step names: over the boulder if it swims, on the boulder if it lives on the bottom. */
function named(thing) {
  const y = thing.sits ? plan.stand.top : plan.swim + (thing.up ?? 0);
  return animal(thing.id, thing, plan.stand.x, y, plan.stand.z - (thing.back ?? 0));
}

/** The hello group: five animals round the boulder, each where `at` says. */
const group = HELLO.group.map((thing) => {
  const [right, up, near] = thing.at;
  return animal(`group${thing.id}`, thing, plan.stand.x + right, up, plan.stand.z + near);
});

const heading = title('Hello', HELLO.words, HELLO.hindi, WATER_COLOURS.hello);
const objects = [...heading, ...group];
const { steps, add: step } = stepsFor('eng-nur-water-animals', tables, old);

// "Hello kids!": the title, and a few of the animals to say what the words mean.
step(HELLO.say, LENGTH.hello, { show: [...heading.map((thing) => thing.id), ...group.map((thing) => thing.id)] });

for (const thing of ANIMALS) {
  const name = cap(thing.id);
  objects.push(...sign(name, thing.word, thing.hindi, WATER_COLOURS[thing.id]));
  objects.push(named(thing));

  // "This is a dolphin. The dolphin is very clever.": the one animal, and its name over it.
  step(thing.say, LENGTH.animal, { show: [`word${name}`, `hindi${name}`, thing.id] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'seabed',
  notes:
    'Ten water animals on the floor of a shallow sea, one at a time. ' +
    '"Hello kids!" first, with a few of them round a boulder. Then each animal alone, swimming over the boulder or sitting on it, with its name in the water over it in solid letters and in Hindi, ' +
    'while the voice names it and says one thing about it ("This is a crab. The crab walks sideways."). ' +
    'All are shown at a size a child can see from a bench, but the whale is still the biggest and is further away. ' +
    'Words and layout both come from tools/build/wateranimals.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
