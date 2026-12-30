/**
 * Where everything stands in Meena's courtyard (app/stages/parivarangan.json),
 * the place the "my family" lesson is taught in, who the family are, and at
 * what second of each step each of them does what.
 *
 * One file for the place and the names hung beside heads (both written by
 * tools/build/myfamily.js) and for the people (parivarlife.js), so the three
 * cannot drift apart. Numbers only, so the browser and the tool can both
 * read it.
 *
 * All in the place's own metres: the child sits at 0 0 0 with their eyes at
 * `eye` and looks along -z. A round courtyard floor, raised like a low stage,
 * lies close in front of them; along the back of it a low strip of the house
 * wall with the door in the middle. Each of the family comes out of the door
 * when the voice names them and walks right up to the front, so that they
 * are half as tall as the picture; their name comes up beside their head;
 * they do one thing with Meena; and then they go to stand in a row at the
 * left, smaller and a little paler, so the next has the front to themselves.
 * The right of the picture is kept for the name.
 */

/** One page, one palette: warm paper, terracotta, cream, and a teal door. */
export const PARIVAR_COLOURS = {
  page: '#ffe3c8',
  wall: '#f3d29c',
  band: '#eba882',
  clay: '#d9774f',
  clayDark: '#b85c3c',
  tile: '#e7a680',
  tileOther: '#e09a72',
  grout: '#f2c7a6',
  stone: '#fbe3c9',
  door: '#2f8f8a',
  doorLight: '#4aa7a0',
  indoors: '#5a3626',
  brass: '#e8b443',
  leaf: '#5d9c50',
  leafDark: '#3f7f43',
  stem: '#7a5a3a',
  sofa: '#f0b64a',
  sofaDark: '#d9952f',
  cushion: '#e9684f',
  heart: '#e8455a',
  card: '#fffaf0',
  frame: '#f2a922',
  frameDark: '#c9781a',
};

/** What happens on each step of the lesson, in step order. */
export const ACTS = ['hello', 'mother', 'father', 'grandmother', 'grandfather', 'brother', 'sister', 'baby', 'family', 'love'];

/**
 * The family, as parivar-folk.js builds them: all eight made the same way,
 * and told apart by what a small child goes by. How tall each is (in
 * metres: `leg` + `torso` + the head, which is `head` across its half) is a
 * clear step from the next; each wears a colour of their own, which is the
 * colour of their name too.
 */
export const FOLK = {
  father: {
    leg: 0.64, torso: 0.534, head: 0.215, wide: 0.17, arm: 0.62, dress: 'shirt', hair: 'short',
    skin: '#cf9566', locks: '#22130c', top: '#2f7fd0', bottom: '#34425e', trim: '#ffffff', shoe: '#3a2a20',
    moustache: { color: '#22130c' }, brows: '#22130c', seed: 1.3,
  },
  grandfather: {
    leg: 0.58, torso: 0.52, head: 0.21, wide: 0.16, arm: 0.58, dress: 'kurta', hair: 'thin',
    skin: '#cf9a70', locks: '#d3d6de', top: '#fbeed2', bottom: '#f1e2c4', trim: '#a8582a', shoe: '#6b4a32',
    moustache: { color: '#d3d6de', big: true }, brows: '#d3d6de', glasses: '#3a2414', seed: 2.1,
  },
  mother: {
    leg: 0.58, torso: 0.49, head: 0.205, wide: 0.145, arm: 0.56, dress: 'saree', hair: 'bun',
    skin: '#dba274', locks: '#2a1710', top: '#d6336c', blouse: '#7a1f4d', trim: '#f7c531', ribbon: '#fff6e6', shoe: '#8a5230',
    bindi: '#c8102e', earrings: '#f7c531', seed: 3.4,
  },
  grandmother: {
    leg: 0.48, torso: 0.47, head: 0.205, wide: 0.178, arm: 0.5, dress: 'saree', hair: 'bun',
    skin: '#d6a077', locks: '#d3d6de', top: '#2aa198', blouse: '#17695f', trim: '#fff3d6', shoe: '#8a5230',
    bindi: '#c8102e', glasses: '#5a3a2a', seed: 4.6,
  },
  sister: {
    leg: 0.42, torso: 0.39, head: 0.195, wide: 0.125, arm: 0.46, dress: 'kameez', hair: 'plait',
    skin: '#dfa97c', locks: '#2a1710', top: '#e0453a', bottom: '#fff3d6', trim: '#f7c531', ribbon: '#f7c531', shoe: '#6b4a32', seed: 5.2,
  },
  meena: {
    leg: 0.27, torso: 0.33, head: 0.195, wide: 0.11, arm: 0.35, dress: 'frock', hair: 'plaits',
    skin: '#dfa97c', locks: '#2a1710', top: '#f7a81b', trim: '#ffffff', ribbon: '#e8453a', shoe: '#e8453a', seed: 0.4,
  },
  brother: {
    leg: 0.23, torso: 0.29, head: 0.185, wide: 0.105, arm: 0.31, dress: 'tee', hair: 'boy',
    skin: '#dba274', locks: '#22130c', top: '#2e9e4f', bottom: '#2c3f6b', trim: '#f7e04a', shoe: '#3d4a66', seed: 6.7,
  },
  baby: {
    leg: 0.085, torso: 0.17, head: 0.15, wide: 0.085, arm: 0.17, dress: 'romper', hair: 'tuft',
    skin: '#e6b48a', locks: '#2a1710', top: '#7d86e0', trim: '#ffffff', seed: 7.9,
  },
};

/** How tall one of the family stands, and how high the middle of their head is. */
export const tallOf = (one) => one.leg + one.torso + 0.02 + one.head * 1.89;
export const headOf = (one) => one.leg + one.torso + 0.02 + one.head * 0.93;
/** How high the middle of a head is when its owner is sitting like a doll (parivar-folk.js `sit`). */
export const headSat = (one) => (one.dress === 'romper' ? one.leg * 0.36 : 0.045 + one.leg * 0.03) + 0.012 + one.torso + 0.02 + one.head * 0.93;

/** Who is named on which step (counted from 1). */
export const NAMED = { mother: 2, father: 3, grandmother: 4, grandfather: 5, brother: 6, sister: 7, baby: 8 };

export function parivarPlan() {
  const eye = { x: 0, y: 1.25, z: 0 };
  /** How high the courtyard floor is: a low stage, so that somebody 2.25 m away is seen whole over the words at the foot of the picture. */
  const floor = 0.45;
  /** The round floor: its middle, and half its width and half its depth. Its front edge is 1.4 m from the child. */
  const court = { x: 0, z: -3.1, rx: 3.05, rz: 1.7, tile: 0.42, edge: 0.17 };
  /** The strip of house wall along the back, and the door in the middle of it. */
  const wall = { z: -4.0, wide: 5.6, high: 1.2, thick: 0.14 };
  const door = { wide: 0.96, straight: 1.3, frame: 0.16, deep: 0.22, opens: 76 };
  /** The tulsi in its pedestal: out at the right end of the floor, clear of where the names come up. */
  const tulsi = { x: 2.64, z: -3.35, size: 0.8 };
  /** The baby's own little sofa. */
  const sofa = { wide: 0.62, deep: 0.42, seat: 0.2, back: 0.46 };
  /** The frame that closes round the family picture: how far off it stands, and its inside edges. */
  const frame = { z: -1.7, left: -0.98, right: 0.98, foot: floor + 0.06, top: 1.735, bar: 0.06 };

  const spots = {
    /** In the doorway, and out of sight inside the house. */
    door: [0, wall.z - 0.05],
    inside: [0, -4.5],
    /** The front, where the one being named stands: the smaller they are, the closer they come. */
    front: {
      mother: [0, -2.0], father: [0, -2.0], grandmother: [0, -2.0], grandfather: [0, -2.0],
      sister: [0, -1.85], brother: [0, -1.7],
    },
    /** Where Meena says hello from, and where she stands to show her family. */
    hello: [0, -1.65],
    host: [-0.64, -1.85],
    /** Where she goes to be with each of them. */
    with: {
      mother: [-0.44, -1.9], father: [-0.34, -1.82], grandmother: [-0.52, -1.85], grandfather: [-0.62, -1.84],
      brother: [-0.6, -1.82], sister: [-0.4, -1.78], baby: [-1.3, -1.95],
    },
    /**
     * Where each waits once they have been named: a row at the left, in the
     * order they will stand in for the picture. The father, the tallest, is
     * the one behind where Meena stands: his face is over her head. The
     * brother waits a step in front of the row, between his grandmother and
     * his mother; the big sister takes her mother's place when the parents
     * have gone in for the baby.
     */
    row: {
      grandfather: [-2.37, -3.6], grandmother: [-1.93, -3.6], mother: [-1.48, -3.6], father: [-1.04, -3.6],
      brother: [-1.42, -3.0], sister: [-1.48, -3.5],
    },
    /** The baby's sofa, in the middle at the front; where his father stands when he has put it down, and his mother to sit him on it. */
    sofa: [0, -1.95],
    behind: [0, -2.5],
    beside: [-0.44, -2.15],
    /**
     * The family picture: the four grown-ups in a row behind, the
     * grandparents on the left and the parents on the right, with a gap in
     * the middle of the row; the big sister in that gap, behind the sofa,
     * her head between the grandmother's and the mother's; the baby on the
     * sofa in the middle, and Raju and Meena sat on the floor either side
     * of him, a step behind the frame so their feet stay inside it.
     */
    photo: {
      grandfather: [-1.06, -3.0], grandmother: [-0.42, -3.0], mother: [0.42, -3.0], father: [1.06, -3.0],
      sister: [0, -2.42], brother: [-0.64, -2.1], meena: [0.66, -2.1],
    },
    /** Where Meena steps to at the very end, to ask the child: outside the frame, beside it, so she hides nobody in it. */
    ask: [1.46, -1.9],
  };

  /** The seconds of a step at which things happen. */
  const times = {
    /** Out of the door and to the front: the old go slower, the boy runs. */
    comes: { all: [0.1, 1.55], grandmother: [0.1, 1.85], grandfather: [0.1, 1.95], brother: [0.1, 1.3], sister: [0.1, 1.5] },
    /** From the front to their place in the row, on the step after their own. */
    goes: { all: [0.05, 1.5], grandmother: [0.05, 1.9], grandfather: [0.05, 2.1] },
    /** A name comes up beside a head as its owner arrives. */
    named: { mother: 1.5, father: 1.5, grandmother: 1.8, grandfather: 1.9, brother: 1.35, sister: 1.45, baby: 2.3 },
    /** Meena goes back to her place as a step begins. */
    back: [0.1, 0.9],
    /** Step 1: Meena waves, the name of the lesson comes up, the door opens, and she goes to her place. */
    hello: { waves: [0.3, 2.4], title: 2.7, opens: [3.0, 4.3], aside: [4.8, 6.1] },
    /** Step 2: the mother has a plate of laddoos; Meena comes, takes one and eats it, and hugs her. */
    mother: { meets: [2.2, 2.9], offers: [2.5, 4.9], takes: [3.2, 3.9], eaten: 4.75, hugs: 4.9 },
    /** Step 3: the father folds his hands; Meena runs to him, jumps, and he lifts her high and sets her down. */
    father: { greets: [1.65, 2.6], meets: [2.15, 2.8], hop: 2.85, up: [3.1, 3.8], down: [5.3, 5.9], land: 6.15, high: 1.0 },
    /** Step 4: the grandmother folds her hands, pats Meena's head, and gives her a sweet out of the fold of her saree. */
    grandmother: { greets: [1.9, 2.8], meets: [2.3, 2.95], pats: [3.0, 4.4], gives: 4.5, takes: 5.25 },
    /** Step 5: the grandfather comes with his stick and a story book; Meena sits down to listen. */
    grandfather: { meets: [2.1, 2.7], sits: 2.6, reads: 2.5, wonder: [4.4, 5.3], claps: [5.5, 6.9] },
    /** Step 6: Raju runs out bouncing his ball, waves, and throws it to Meena, who throws it back. */
    brother: { waves: [1.7, 2.7], meets: [2.1, 2.7], toss: [3.0, 3.5], again: [4.2, 4.7], up: 5.2 },
    /** Step 7: Rani comes with her school bag, waves, and ruffles Meena's hair. Then the parents slip indoors, to fetch the baby. */
    sister: { waves: [1.6, 2.6], meets: [2.3, 2.9], ruffles: [3.0, 4.6], fetch: { father: [5.3, 6.9], mother: [5.7, 7.4] } },
    /** Step 8: the father brings the sofa and puts it down; the mother brings the baby and sits him on it; he claps. */
    baby: { father: [0.05, 1.2], puts: [1.2, 1.55], mother: [0.25, 1.5], sits: [1.55, 2.2], kneels: 2.45, claps: 2.7 },
    /** Step 9: everybody comes together, the frame closes round them, and the camera flashes. */
    family: { gather: [0.2, 2.0], poses: 2.1, frame: [2.45, 3.05], flash: 3.12, cheer: [3.7, 8.4] },
    /** Step 10: the heart, a wave from all, and Meena steps forward to ask. */
    love: { heart: 0.9, cheer: [1.0, 4.4], asks: [5.0, 6.2] },
  };

  return { eye, floor, court, wall, door, tulsi, sofa, frame, spots, times };
}
