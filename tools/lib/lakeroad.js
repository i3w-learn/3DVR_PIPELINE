/**
 * What the transport lessons share: the lake road (app/stages/lakeroad.json)
 * and the things that go on it.
 *
 * The child stands on the pavement and looks across, in this order, at a
 * road, a railway line, a lake and the sky over it. A thing that is being
 * named stands straight in front of the child in the place it really goes:
 * a car on the road, the train on the rails, a boat on the water, an
 * aeroplane in the sky. Its name is in solid letters in the air with it, and
 * its Hindi name on a card beside the letters.
 *
 * Used by tools/build/transport.js (the kinds of transport),
 * tools/build/transportsort.js (the touch game) and
 * tools/build/specialvehicles.js (vehicles that do a special job), so a car
 * is the same car, the same size and in the same place, in all of them.
 */

import { SPACING, letterHeight } from './board.js';
import { at } from './shelf.js';

export const STAGE = 'lakeroad';

/** Where the child's eyes are (the stage's `start`), for working out how far off a thing is. */
const EYE = { y: 1.25, z: 0.2 };

/** The card a Hindi word is written on, the same pale yellow in every lesson. */
const CARD = '#fff3b0';

/**
 * The places a thing can be, as metres in front of the child (`z`).
 *
 * `near` and `far` are the two lanes of the road. Traffic in India keeps to
 * the left, so a thing on the near lane heads to the child's left and one on
 * the far lane to their right: `heads` is the way its nose points (1 right,
 * -1 left). The small things stand on the near lane, where a bicycle is big
 * enough to see; a bus stands on the far one, where the child sees all of it
 * without turning their head.
 *
 * `water` and `deep` are on the lake (the ship is far out, as a ship is), and
 * `sink` is how far a hull sits down in the water as a share of its height:
 * a boat that only touches the water is a toy put down on glass.
 *
 * `sky` is over the lake. A flyer's name hangs UNDER it, between it and the
 * water: over it, the child would have to tip their head right back to read.
 */
export const PLACES = {
  near: { z: -3.9, heads: -1 },
  far: { z: -6.6, heads: 1 },
  rail: { z: -10, heads: 1 },
  water: { z: -15.5, heads: 1, sink: 0.12 },
  deep: { z: -30, heads: 1, sink: 0.1 },
  sky: { heads: 1, under: true },
};

/**
 * Every thing the lessons name. `long` is its length in metres (`tall` for
 * the ones that are better measured upright); the road things are their real
 * size or a little under it, and the things on the lake and in the sky are
 * as big as they need to be to be seen from the pavement. `nose` is for a
 * model that was not made facing the child: the turn that makes it so. `at`
 * overrides where in its place it stands.
 * `comes` is how it arrives: it drives or sails in from the side it would
 * come from, or flies down out of the sky. `behind` stands its name that many
 * metres further off than it is: a rocket climbs up past its name, and must
 * pass in front of the letters, not through them.
 */
export const THINGS = {
  car: { model: 'realcar', word: 'CAR', hindi: 'कार', color: '#c62828', place: 'near', long: 3.9 },
  bus: { model: 'realbus', word: 'BUS', hindi: 'बस', color: '#1b7a3a', place: 'far', long: 8 },
  bicycle: { model: 'realbicycle', word: 'BICYCLE', hindi: 'साइकिल', color: '#1565c0', place: 'near', long: 2, at: { z: -3.3 }, comes: 'pop' },
  train: { model: 'realtrain', word: 'TRAIN', hindi: 'रेलगाड़ी', color: '#b3261e', place: 'rail', long: 9, from: 30 },
  auto: { model: 'realauto', word: 'AUTO', hindi: 'ऑटो', color: '#1f7a2e', place: 'near', long: 2.9 },

  boat: { model: 'realboat', word: 'BOAT', hindi: 'नाव', color: '#6b3f1d', place: 'water', long: 9.5, at: { z: -14.8 } },
  ship: { model: 'realship', word: 'SHIP', hindi: 'जहाज़', color: '#b3261e', place: 'deep', long: 34, from: 44 },
  sailboat: { model: 'realsailboat', word: 'SAILBOAT', hindi: 'पाल वाली नाव', color: '#1565c0', place: 'water', tall: 8.6, at: { z: -16.5 } },

  aeroplane: { model: 'realairplane', word: 'AEROPLANE', hindi: 'हवाई जहाज़', color: '#1b7a3a', place: 'sky', long: 20, at: { y: 10.8, z: -27 }, comes: 'fly', from: 36 },
  helicopter: { model: 'realhelicopter', word: 'HELICOPTER', hindi: 'हेलीकॉप्टर', color: '#2e6b2e', place: 'sky', long: 11, at: { y: 8.4, z: -19 }, comes: 'fly', from: 22, nose: 90 },
  rocket: { model: 'realrocket', word: 'ROCKET', hindi: 'रॉकेट', color: '#d32f2f', place: 'sky', tall: 9, at: { y: 6.4, z: -23 }, comes: 'launch', from: 5, upright: true, behind: 2 },

  policecar: { model: 'realpolicecar', word: 'POLICE CAR', hindi: 'पुलिस की गाड़ी', color: '#1a3f8f', place: 'near', long: 4.6 },
  ambulance: { model: 'realambulance', word: 'AMBULANCE', hindi: 'एम्बुलेंस', color: '#c62828', place: 'far', long: 5.5 },
  fireengine: { model: 'realfiretruck', word: 'FIRE ENGINE', hindi: 'दमकल', color: '#c62828', place: 'far', long: 7 },
  schoolbus: { model: 'realschoolbus', word: 'SCHOOL BUS', hindi: 'स्कूल बस', color: '#b8860b', place: 'far', long: 8 },
  bulldozer: { model: 'realbulldozer', word: 'BULLDOZER', hindi: 'बुलडोज़र', color: '#a86a00', place: 'far', long: 4.6 },
};

/**
 * The three places themselves, as words that stand IN them: ROAD on the road,
 * WATER on the lake, SKY in the sky. They are spread across the view so that
 * none hides another: the road's word to the left, the lake's to the right,
 * the sky's in the middle and high. `letters` is how tall the letters are,
 * `foot` the height of their feet; the Hindi card is over the first two and
 * under the third.
 */
export const WHERE = {
  road: { word: 'ROAD', hindi: 'सड़क', color: '#37474f', x: -4.6, z: -5.2, letters: 0.9, foot: 0.02, card: 0.5 },
  water: { word: 'WATER', hindi: 'पानी', color: '#0d5c8c', x: 5.2, z: -17, letters: 1.9, foot: 0.5, card: 1.2 },
  sky: { word: 'SKY', hindi: 'आसमान', color: '#1976d2', x: 0, z: -25, letters: 2.6, foot: 9.2, card: 1.7, under: true },
};

/**
 * `lakeroad({ library, font })` gives the lessons their makers:
 *
 *   thing(id, key, more)   one of THINGS standing in its place
 *   name(key, object, as)  its name in the air: letters and a Hindi card (`as` names them, for a second copy of a thing)
 *   toy(id, key, spot, long)  the same thing small, standing on a table and rocking
 *   where(key)             one of the three place words
 *   title(key, word, hindi, color)  a title over the road
 *   ids(list)              the ids of a list of objects
 *   strip(list)            the objects as the lesson file wants them
 */
export function lakeroad({ library, font }) {
  /** How wide a word is for each metre its letters are tall. */
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);

  /**
   * A word in solid letters, centred on `x` with its feet at `y`. Letters
   * have no space among them, so two words ("FIRE ENGINE") are two sets of
   * letters side by side with a gap between.
   */
  function letters(id, word, color, height, x, y, z, more = {}) {
    const GAP = 0.5;
    const words = word.split(' ');
    let left = x - ((words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1)) * height) / 2;
    return words.map((text, i) => {
      const width = wide(text) * height;
      const middle = left + width / 2;
      left += width + GAP * height;
      return {
        id: `${id}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: text, height, depth: Math.round(height * 30) / 100, drop: 3, color, float: true, shadow: false, spacing: SPACING },
        position: at(middle, y, z),
        ...more,
      };
    });
  }

  const card = (id, hindi, height, x, y, z) => ({
    id, build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height, card: CARD },
    position: at(x, y, z),
    arrive: 'pop',
  });

  /** The tallest the letters of `word` may be to fit in `widest` metres. */
  const fit = (word, most, widest) => {
    const GAP = 0.5;
    const words = word.split(' ');
    const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
    return Math.min(most, Math.floor((widest / perMetre) * 100) / 100);
  };

  /**
   * One thing standing in its place, side on to the child. The object carries
   * what its name needs (`top`, `bottom`, `x`, `z`, `under`); `strip()` takes
   * those off again before the lesson is written.
   */
  function thing(id, key, more = {}) {
    const what = THINGS[key];
    if (!what) throw new Error(`there is no thing called ${key}`);
    const size = library[what.model];
    if (!size) throw new Error(`${what.model} is not in the library`);
    const place = PLACES[what.place];
    const grown = Math.round((what.tall ? what.tall / size.height : what.long / Math.max(size.depth, size.width)) * 1000) / 1000;
    const tall = size.height * grown;
    const x = what.at?.x ?? 0;
    const z = what.at?.z ?? place.z;
    const y = what.at?.y ?? -(place.sink ?? 0) * tall;
    // A model faces the child as it comes; a quarter turn is side on, nose to the child's right.
    const yaw = what.upright ? 0 : 90 * place.heads + (what.nose ?? 0);
    const comes = what.comes ?? 'walk';
    const arrive = comes === 'pop' ? 'pop'
      // A rocket goes up: it starts `from` metres under its place and climbs to it.
      : comes === 'launch' ? { how: 'launch', from: y - (what.from ?? 3), duration: 3.2 }
      // It comes from behind its own tail: a thing whose nose points right comes in from the left.
      : { how: comes, from: what.from ?? 16, side: -place.heads, duration: comes === 'fly' ? 4.5 : 3.4 };
    return {
      id, model: what.model,
      position: at(x, y, z),
      rotation: `0 ${yaw} 0`,
      scale: at(grown, grown, grown),
      arrive,
      // Nothing on the lake or in the sky throws a shadow the child could see: water does not take one.
      ...(what.place === 'water' || what.place === 'deep' || what.place === 'sky' ? { castShadow: false, contact: false } : {}),
      top: y + tall, bottom: y, x, z, under: Boolean(place.under),
      ...more,
    };
  }

  /**
   * The name of a thing, in the air with it. The letters are sized by how far
   * off the thing is, so a ship's name out on the lake reads as easily as a
   * car's on the road: about as tall, to the eye, in every place.
   */
  function name(key, object, as = key) {
    const what = THINGS[key];
    const far = Math.hypot(object.z - EYE.z, (object.under ? object.bottom : object.top) - EYE.y);
    const most = far * (far < 12 ? 0.115 : 0.09);
    const height = fit(what.word, most, far * 0.92);
    const cardTall = Math.round(most * 0.78 * 100) / 100;
    const gap = most * 0.42;
    const id = as[0].toUpperCase() + as.slice(1);
    const z = object.z - (what.behind ?? 0);
    if (object.under) {
      // Twice the gap under a flyer: wheels, skids and a rocket's flame hang down to its foot, and letters right under them read as one tangle.
      const feet = object.bottom - gap * 2 - height;
      return [
        ...letters(`word${id}`, what.word, what.color, height, object.x, feet, z),
        card(`hindi${id}`, what.hindi, cardTall, object.x, feet - most * 0.3 - cardTall, z),
      ];
    }
    const foot = object.top + gap;
    return [
      ...letters(`word${id}`, what.word, what.color, height, object.x, foot + cardTall + most * 0.3, z),
      card(`hindi${id}`, what.hindi, cardTall, object.x, foot, z),
    ];
  }

  /**
   * The same thing as a toy `long` metres from end to end, standing at `spot`
   * side on to the child and rocking slowly a little way to each side, which
   * shows it is a solid thing and never turns it end on (a ship end on is a
   * post). The touch game shows each thing this way, on a table on the
   * pavement: shown in its own place, a car on the road would give the
   * answer away.
   */
  function toy(id, key, spot, long, more = {}) {
    const what = THINGS[key];
    const size = library[what.model];
    if (!size) throw new Error(`${what.model} is not in the library`);
    const grown = Math.round((long / Math.max(size.depth, size.width)) * 1000) / 1000;
    return {
      id, model: what.model,
      position: at(spot.x, spot.y, spot.z),
      rotation: `0 ${78 + (what.nose ?? 0)} 0`,
      scale: at(grown, grown, grown),
      arrive: 'pop',
      turn: { period: 12, swing: 30 },
      top: spot.y + size.height * grown, bottom: spot.y, x: spot.x, z: spot.z, under: false,
      ...more,
    };
  }

  /** One of the three place words, standing in its place, with its Hindi card. */
  function where(key) {
    const place = WHERE[key];
    const id = key[0].toUpperCase() + key.slice(1);
    const cardY = place.under ? place.foot - place.letters * 0.3 - place.card : place.foot + place.letters + place.letters * 0.28;
    return [
      // The road's word stands on the road and throws its shadow on it, as a thing standing there would.
      ...letters(`place${id}`, place.word, place.color, place.letters, place.x, place.foot, place.z, key === 'road' ? { castShadow: true } : {}),
      card(`placeHindi${id}`, place.hindi, place.card, place.x, cardY, place.z),
    ];
  }

  /** A title in the air over the far side of the road, for a lesson's greeting. */
  function title(key, word, hindi, color) {
    const z = PLACES.far.z;
    const height = fit(word, 0.85, 7.6);
    return [
      ...letters(`word${key}`, word, color, height, 0, 3.05, z),
      card(`hindi${key}`, hindi, 0.66, 0, 2.1, z),
    ];
  }

  const ids = (list) => list.map((object) => object.id);

  /** The objects as the lesson file wants them: without what only the layout needed. */
  const strip = (list) => list.map(({ top, bottom, x, z, under, ...object }) => object);

  return { thing, toy, name, where, title, ids, strip, letters, card };
}

/**
 * Why these lessons may hold more than a lesson usually does, said once for
 * all three (each gives its own numbers).
 */
export const WHY =
  'The checker counts everything the lesson places at once, and the things on the road twice over for their sun shadows; a step shows one thing, or at most two. ' +
  'Eleven models stand in the place (street light, bus shelter, bench, jetty, cliff, lighthouse, palm, rocks, mango tree and two houses) where a place is allowed four: ' +
  'a road with nothing beside it is a strip of grey on a field, and the one place serves all three transport lessons. ' +
  'The eleven together are under 5 MB.';
