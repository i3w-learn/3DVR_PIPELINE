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
 * a stool, a bucket and a mug to bathe with; a wash tub with a line of washing; two pots of
 * flowers; two dustbins. `NEEDS` says which a step shows. The step's name is
 * always in the same place, at the upper left, so whoever is tall stands in
 * the middle or to the right, and nothing under the name reaches up to it.
 *
 * Everything the life builds is measured from the TOP OF THE STAND: the child
 * sits at 0 0 0 of the place and looks along -z, their eyes `EYE` metres up,
 * and the stand's top is `STAND.high` above the floor. So a height here is a
 * height above the stand; the tool adds `STAND.high` for what it places.
 * The stand is there so that the people can be near: on a flat screen the
 * words cover the floor nearer than about 2.2 m, and a girl of 1.1 m standing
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
  close: ['tap'], drip: ['tap'], bucket: ['tap', 'bed'], bins: ['bins'], save: ['tap', 'bins'],
};

/**
 * How each step's scene sits on the stand, so that the group is in the middle
 * and as big as the step allows: moved `x` metres to the right, and `k` times
 * its size (grown about the middle of the washing place, so nothing leaves the
 * stand). The stand itself never moves.
 */
export const FIT = {
  hello: { x: 0.27, k: 1.06 }, drink: { x: 0.44, k: 1.14 }, cook: { x: 0.12, k: 1.04 }, bathe: { x: 0.3, k: 1.36 }, wash: { x: 0.14, k: 1.06 }, plants: { x: 0.12, k: 1.1 },
  close: { x: 0.5, k: 1.07 }, drip: { x: 0.44, k: 1.05 }, bucket: { x: -0.02, k: 1.04 }, bins: { x: 0.1, k: 1.14 }, save: { x: -0.24, k: 1.02 },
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
  const tap = { mouth: [at.x, 0.76, at.z], knob: [at.x - 0.13, 0.93, at.z], neck: [at.x - 0.13, 0.84, at.z] };
  const post = { x: at.x - 0.3, z: at.z, wide: 0.26, high: 0.86 };
  const wash = { x0: at.x - 0.48, x1: at.x + 0.62, z0: at.z - 0.45, z1: at.z + 0.33, top: 0.06 };

  /** A plastic bucket: how high, and its radius at the rim and at the foot. Where it stands is the step's. */
  const bucket = { high: 0.42, top: 0.19, foot: 0.145 };

  /**
   * The kitchen counter, its long side to the child: white tiles, a dark
   * stone top, the stove on it with a glass pot, and rice and vegetables
   * waiting at the other end. The cook stands at its right end, turned half
   * to the child, so all of her is seen.
   */
  const kitchen = { x0: -0.95, x1: 0.62, z0: -2.26, z1: -1.74, top: 0.6 };
  const stove = { x: 0.1, z: -2.0, high: 0.08 };
  const pot = { x: stove.x, z: stove.z, r: 0.25, high: 0.28 };
  const jugRest = [0.48, -1.93];

  /**
   * The bathing place: a floor of pale tiles like the one under the tap, a
   * low wooden stool the girl sits on, the same red bucket at her side, and
   * her duck on the floor at the other. A bath with a bucket and a mug, as
   * the lesson asks for later; not a tub.
   */
  const bath = {
    x0: -0.6, x1: 0.72, z0: -2.34, z1: -1.7, top: 0.05,
    stool: { x: 0, z: -2.08, high: 0.17, r: 0.19 }, girl: { facing: deg(10) }, bucket: [0.5, -2.0], duck: [-0.42, -1.82],
  };

  /** The wash tub on its low wooden table (`foot` is how high the table is), and the line of washing behind: `hung` is where along it the three things hang (none behind her head). */
  const tub = { x: 0.2, z: -1.86, r: 0.37, foot: 0.17, high: 0.27 };
  const line = { x: 0, z: -3.05, half: 1.5, high: 1.12, hung: [-1.02, -0.5, 1.02] };

  /**
   * Pots of flowers; `high` is the top of the pot. [0] and [2] are the two
   * in the garden, [0] the one the girl waters from her can; [1] stands at
   * the right of the washing place (`bed`), watered from the mug.
   */
  const plants = [
    { x: 0.1, z: -1.85, high: 0.31 },
    { x: 1.36, z: -1.87, high: 0.31 },
    { x: -0.5, z: -1.95, high: 0.31 },
  ];

  /** The two dustbins, one on each side of the girl: green for what rots, blue for what does not. Each lid is hinged on its outer side. */
  const bins = { z: -2.0, green: -0.36, blue: 0.76, r: 0.22, high: 0.52 };

  /** Where the child's eyes are, for whoever looks at them. */
  const child = { x: 0, y: EYE - STAND.high, z: 0 };

  /** Where the drop of water waits when it has nothing to do: at the front of the stand, on the left, under the name. Like `child`, this is a place on the stand itself, whatever the scene is moved by (`FIT`). */
  const home = [-0.98, 0, -1.64];

  /** Where each stands on each step (`facing` in radians: 0 looks at the child, +π/2 looks along +x; `turned` is the way they face when they turn to the child). */
  const spots = {
    hello: { girl: { x: at.x + 0.4, z: at.z - 0.16, facing: deg(-46), last: deg(-6) }, mother: { x: 0.9, z: at.z - 0.25, facing: deg(-12) } },
    // A little behind the tap and turned a little to the child: the tap, the glass and her face are all seen.
    drink: { girl: { x: at.x + 0.38, z: at.z - 0.16, facing: deg(-52), turned: deg(-58), last: deg(-12) } },
    cook: { mother: { x: 1.0, z: -2.1, facing: deg(-40) } },
    // Behind the tub, her face to the child: the shirt she lifts hangs from both her hands over the water, below her face.
    wash: { mother: { x: 0.2, z: -2.32, facing: 0 } },
    plants: { girl: { x: 0.9, z: -1.96, facing: deg(-26) } },
    close: { girl: { from: { x: 1.12, z: at.z - 0.12 }, x: at.x + 0.38, z: at.z - 0.2, facing: deg(-50), turned: deg(-10) } },
    drip: { mother: { from: { x: 1.4, z: at.z - 0.17 }, x: at.x + 0.42, z: at.z - 0.17, facing: deg(-48), turned: deg(-14) } },
    bucket: {
      // Her mother comes along the back of the stand to the tap; the girl comes after her, and round to the bucket.
      mother: { from: { x: 1.6, z: -2.5 }, x: at.x + 0.42, z: at.z - 0.24, facing: deg(-48), turned: deg(-4) },
      // She faces the bucket to fill her mug (`facing`), then turns to the flower (`turned`), and at the end to the child (`last`).
      girl: { from: { x: 1.75, z: -2.6 }, by: { x: 1.2, z: -2.4 }, x: 0.86, z: -1.98, facing: deg(-40), turned: deg(24), last: deg(8) },
      // The bucket she fills her mug from: in front of her and to the left, clear of the flower.
      bucket: [0.52, -1.72],
      // The pipe runs off the front of the washing place and ends pointing left, where nobody stands; `pool` is where its water lies.
      hoseEnd: [-0.42, -1.53],
      pool: [-0.9, -1.63],
    },
    bins: { girl: { x: 0.2, z: bins.z + 0.04, facing: 0 } },
    // `bins` is where the two dustbins are moved to, and how big they are there; `drop` is where the drop of water jumps, between the two of them.
    save: { girl: { x: 0.24, z: at.z + 0.02, facing: deg(2) }, mother: { x: 0.96, z: at.z - 0.2, facing: deg(-10) }, drop: [0.6, 0, -1.6], bins: { green: 1.42, blue: 1.81, z: -2.1, k: 0.74 } },
  };

  /**
   * The step's name in the air: the word in solid letters, standing still
   * on one line, and its Hindi on a card under it with a clear gap between.
   * Always at the upper left, at the same height. `top` is the top of the
   * letters, 25 degrees over the child's eyes; `most` is how tall a letter
   * may be and `widest` how long the word; `gap` is the space between the
   * letters and the card, and `card` how tall the card is. A name of three
   * words is written on two lines, its letters `two` tall, `apart` from each
   * other, and starts `raised` higher, so that its card is over the tap too. These are
   * measured from the FLOOR, as the tool places them.
   */
  const sign = { x: -1.18, top: 2.42, z: -2.9, most: 0.3, widest: 1.68, gap: 0.12, card: 0.27, two: 0.23, apart: 0.08, raised: 0.22 };

  return { at, tap, post, wash, bucket, kitchen, stove, pot, jugRest, bath, tub, line, plants, bins, child, home, spots, sign };
}
