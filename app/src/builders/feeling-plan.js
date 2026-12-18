/**
 * Where everything stands in the feelings lesson: a child's bedroom.
 *
 * Shared by the tool that writes the lesson and the place
 * (tools/build/feelings.js) and by the life in the room (feelinglife.js),
 * so the girl, the things that make her feel, the names in the air and the
 * faces beside them cannot disagree about where they are.
 *
 * Metres, in the place's own space: the child watching sits at 0 0 0 and
 * looks along -z. The girl stands in the middle of the room facing them.
 *
 * The room is a downloaded bedroom (`realkidbedroom`: a red wall with a
 * window on the left, a blue wall behind the bed, a desk, a wardrobe), made
 * 1.3 times its size, the same 1.3 the girl is grown by, so she and her bed
 * agree. It comes with two walls; `walls` are the other two, the ceiling and
 * the floor the child sits on (feelinglife.js, `feelingwalls`).
 */

/** The feelings, in lesson order. Each is a step, and an act of the girl's (feelinglife.js). */
export const FEELINGS = ['happy', 'sad', 'angry', 'scared', 'surprised', 'sleepy'];

/** The colour of each feeling's name. */
export const FEELING_COLOURS = {
  hello: '#ff8a3d',
  happy: '#f2a900',
  sad: '#2f78d0',
  angry: '#e0352b',
  scared: '#8a4fd1',
  surprised: '#f0508a',
  sleepy: '#1f9e8f',
};

/** How much bigger than it came the bedroom is made. */
export const GROWN = 1.3;

export function feelingPlan() {
  /** Where the bedroom model stands, and the inside of its two walls, its floor and its front edge, as measured in the place. */
  const model = { x: -0.2, y: -0.26 * GROWN, z: -3.4 };
  const room = {
    left: model.x - 1.8 * GROWN,
    back: model.z - 1.8 * GROWN,
    right: model.x + 2.11 * GROWN,
    front: model.z + 2.04 * GROWN,
    top: (2.8 - 0.26) * GROWN,
  };
  return {
    model,
    room,
    /** The walls the model does not have: on the right, behind the child, and a ceiling; and the floor out to the wall behind. */
    walls: { right: room.right, behind: 1.25, left: room.left, back: room.back, front: room.front, top: room.top },
    /** The girl: where she stands and how tall she is (a four-year-old, grown by the same 1.3, so she is not tiny three metres off). */
    girl: { x: 0.05, z: -2.05, facing: 0, height: 1.3 },
    /** The thing that makes her feel: on the floor beside her, on the child's right. */
    cause: { x: 0.82, z: -2.25 },
    /** The window in the red wall on the left, where the lightning is. */
    window: { x: room.left, z: model.z - 0.14 * GROWN, low: 0.75, high: 2.35 },
    /** The name in the air over the bed, and its Hindi on a card under it (tools/lib/clearing.js `signs`). */
    sign: {
      stand: { x: 0.05 },
      word: { y: 2.62, z: -4.1, most: 0.44, widest: 2.8 },
      hindi: { y: 2.2, z: -4.06, height: 0.3 },
    },
    /** The face that shows the feeling: a round picture-card face in the air on the child's left of the girl. */
    face: { x: -1.2, y: 1.6, z: -2.5, size: 0.56 },
    /** The six faces side by side, for the last step. */
    faces: { y: 1.72, z: -3.3, size: 0.4, gap: 0.12 },
  };
}
