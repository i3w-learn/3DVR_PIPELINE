/**
 * Where everything stands in the save-water lesson (app/stages/nalchowk.json),
 * and where each step's name is written.
 *
 * One file for the place (written by tools/build/savewater.js), the life in
 * it (savewaterlife.js) and the names hung in the air (the same tool), so the
 * three cannot drift apart. Numbers only, so the browser and the tool can
 * both read it.
 *
 * The lesson is taught on a plain page of one colour. On it is a low round
 * stand, like a small stage, and each step shows ONE small scene on the
 * stand, close to the child, and nothing else: a tap
 * on its pillar over a tiled washing place; a kitchen counter with a stove;
 * a bath tub full of foam; a wash tub with a line of washing; two pots of
 * flowers; two dustbins. `NEEDS` says which a step shows. The step's name is
 * always in the same place, at the upper left, so whoever is tall stands in
 * the middle or to the right, and nothing under the name is taller than the
 * girl's shoulder.
 *
 * Everything the life builds is measured from the TOP OF THE STAND: the child
 * sits at 0 0 0 of the place and looks along -z, their eyes `EYE` metres up,
 * and the stand's top is `STAND.high` above the floor. So a height here is a
 * height above the stand; the tool adds `STAND.high` for what it places.
 * The stand is there so that the people can be near: on a flat screen the
 * words cover the floor nearer than about 2.2 m, and a girl of 1.3 m standing
 * on the floor is all in the lower half of the picture. On the stand she can
 * be two metres off, and nothing on it nearer than 1.4 m is hidden.
 */

/** How high the child's eyes are: a child sitting. */
export const EYE = 1.1;

/** The stand everything is on: how high, where its middle is, and how far it reaches to the sides and to the front and back. */
export const STAND = { high: 0.42, x: 0, z: -2.45, rx: 2.0, rz: 1.12 };

/** Every word is written in this one deep blue; the water and what is used with it are the colour on the page. */
export const WORD = '#1557b0';

/**
 * What happens on each step of the lesson, in step order: the name of a
 * method in savewaterlife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'drink', 'cook', 'bathe', 'wash', 'plants', 'close', 'drip', 'bucket', 'bins', 'save'];

/**
 * Which scenes a step shows: `tap` (the washing place, its tap, the bucket,
 * mug and glass), `kitchen`, `bath`, `tub`, `garden` (two pots of flowers),
 * `bed` (the one pot by the tap) and `bins`. Everything else is put away.
 */
export const NEEDS = {
  hello: ['tap'], drink: ['tap'], cook: ['kitchen'], bathe: ['bath'], wash: ['tub'], plants: ['garden'],
  close: ['tap'], drip: ['tap'], bucket: ['tap', 'bed'], bins: ['bins'], save: ['tap'],
};

/** Models the tool stands in a scene, by the id it gives them, for the life to show and hide with the scene. There are none now: every scene is built by the life. */
export const MODELS = {};

const deg = (d) => (d * Math.PI) / 180;

export function waterPlan() {
  /**
   * The washing place: a floor of pale tiles a hand high, and the pillar the
   * tap stands out of. The tap's spout points along +x; `mouth` is where the
   * water leaves it, `knob` the wheel on top.
   */
  const at = { x: -0.3, z: -2.0 };
  const tap = { mouth: [at.x, 0.78, at.z], knob: [at.x - 0.13, 0.95, at.z], neck: [at.x - 0.13, 0.86, at.z] };
  const post = { x: at.x - 0.3, z: at.z, wide: 0.26, high: 0.88 };
  const wash = { x0: at.x - 0.48, x1: at.x + 0.75, z0: at.z - 0.45, z1: at.z + 0.33, top: 0.06 };

  /** A plastic bucket: how high, and its radius at the rim and at the foot. Where it stands is the step's. */
  const bucket = { high: 0.42, top: 0.19, foot: 0.145 };

  /**
   * The kitchen counter, its long side to the child: white tiles, a dark
   * stone top, the stove on it with a glass pot, and rice and vegetables
   * waiting at the other end. The cook stands at its right end, turned half
   * to the child, so all of her is seen.
   */
  const kitchen = { x0: -1.0, x1: 0.7, z0: -2.26, z1: -1.74, top: 0.66 };
  const stove = { x: 0.1, z: -2.0, high: 0.08 };
  const pot = { x: stove.x, z: stove.z, r: 0.25, high: 0.28 };
  const jugRest = [0.53, -1.95];

  /** The bath: a long tub heaped with foam (`long` and `wide` are how many times a round tub 0.88 m across it is each way), and where the girl is in it: she stands, sunk to her chest (`y` is where her feet are, out of sight under the foam and the top of the stand). */
  const bath = { x: 0.15, z: -1.95, long: 1.4, wide: 1.15, rim: 0.56, water: 0.46, girl: { x: 0.08, z: -2.03, y: -0.45, facing: deg(6) } };

  /** The wash tub on the floor of the stand, and the line of washing behind: `hung` is where along it the three things hang (none behind her head). */
  const tub = { x: 0.2, z: -1.92, r: 0.38, high: 0.3 };
  const line = { x: 0, z: -3.05, half: 1.5, high: 1.26, hung: [-1.15, -0.68, 1.2] };

  /**
   * Pots of flowers; `high` is the top of the pot. [0] and [2] are the two
   * in the garden, [0] the one the girl waters from her can; [1] stands at
   * the right of the washing place (`bed`), watered from the mug.
   */
  const plants = [
    { x: 0.1, z: -1.85, high: 0.31 },
    { x: 1.3, z: -1.87, high: 0.31 },
    { x: -0.5, z: -1.95, high: 0.31 },
  ];

  /** The two dustbins, one on each side of the girl: green for what rots, blue for what does not. Each lid is hinged on its outer side. */
  const bins = { z: -2.0, green: -0.32, blue: 0.72, r: 0.24, high: 0.68 };

  /** Who is in the lesson, and how tall: a girl of eight or nine, and her mother. */
  const people = { girl: 1.3, mother: 1.58 };

  /** Where the child's eyes are, for whoever looks at them. */
  const child = { x: 0, y: EYE - STAND.high, z: 0 };

  /** Where the drop of water waits when it has nothing to do: at the front of the stand, on the left, under the name. */
  const home = [-0.98, 0, -1.64];

  /** Where each stands on each step (`facing` in radians: 0 looks at the child, +π/2 looks along +x; `turned` is the way they face when they turn to the child). */
  const spots = {
    hello: { girl: { x: at.x + 0.42, z: at.z - 0.08, facing: deg(-62) }, mother: { x: 1.0, z: at.z - 0.25, facing: deg(-12) } },
    // A little behind the tap and turned a little to the child: the tap, the glass and her face are all seen.
    drink: { girl: { x: at.x + 0.38, z: at.z - 0.1, facing: deg(-66), turned: deg(-48) } },
    cook: { mother: { x: 1.0, z: -2.05, facing: deg(-55) } },
    // Behind the tub and to one side of it, on a low wooden seat (`seat` high), turned to the child: the shirt she lifts hangs over the tub beside her.
    wash: { mother: { x: -0.22, z: -2.34, facing: deg(22), seat: 0.14 } },
    plants: { girl: { x: 0.8, z: -1.92, facing: deg(-40) } },
    close: { girl: { from: { x: 1.75, z: at.z - 0.1 }, x: at.x + 0.42, z: at.z - 0.13, facing: deg(-66), turned: deg(-20) } },
    drip: { mother: { from: { x: 1.8, z: at.z - 0.17 }, x: at.x + 0.44, z: at.z - 0.15, facing: deg(-70), turned: deg(-24) } },
    bucket: {
      // Her mother comes along the back of the stand to the tap; the girl comes after her, and round to the bucket.
      mother: { from: { x: 1.8, z: -2.5 }, x: at.x + 0.48, z: at.z - 0.21, facing: deg(-70), turned: deg(-8) },
      // She faces the bucket to fill her mug (`facing`), then turns to the flower (`turned`), her side to the child, and at the end to the child (`last`).
      girl: { from: { x: 1.9, z: -2.6 }, by: { x: 1.2, z: -2.4 }, x: 0.86, z: -1.95, facing: deg(-52), turned: deg(74), last: deg(30) },
      // The bucket she fills her mug from: in front of her and to the left, clear of the flower.
      bucket: [0.5, -1.66],
      // The pipe runs off the front of the washing place and ends pointing left, where nobody stands; `pool` is where its water lies.
      hoseEnd: [-0.5, -1.53],
      pool: [-1.02, -1.61],
    },
    bins: { girl: { x: 0.2, z: bins.z + 0.08, facing: 0 } },
    save: { girl: { x: 0.3, z: at.z + 0.05, facing: deg(4) }, mother: { x: 1.05, z: at.z - 0.2, facing: deg(-14) } },
  };

  /**
   * The step's name in the air: the word in solid letters, standing still
   * on one line, and its Hindi on a card under it with a clear gap between.
   * Always at the upper left, at the same height. `top` is the top of the
   * letters, 25 degrees over the child's eyes; `most` is how tall a letter
   * may be and `widest` how long the word; `gap` is the space between the
   * letters and the card, and `card` how tall the card is. These are
   * measured from the FLOOR, as the tool places them.
   */
  const sign = { x: -1.18, top: 2.42, z: -2.9, most: 0.3, widest: 1.68, gap: 0.12, card: 0.27 };

  return { at, tap, post, wash, bucket, kitchen, stove, pot, jugRest, bath, tub, line, plants, bins, people, child, home, spots, sign };
}
