/**
 * Where everybody stands in "Our clothes" (poshak.js) when the lesson is seen in a HEADSET.
 *
 * The lens shows less to the sides than the flat screen, and what stands back looks small in it. So in a headset the play has places of its own: who wears
 * or shows the new piece stands 2.2 m from the eyes and within 15 degrees of the middle, the others beside them within 25 degrees and free of the post.
 * Nobody waits at the far wall, mother rests beside the children and not on the veranda, and in the rain all three stay where they are seen. Only while the
 * cards hang does she go to the door: beside the children the third card would cover her face. What is done, and when, is that of poshak-acts.js.
 * The flat screen never uses this file.
 *
 * Places as there: real metres (the play stands 1.65 times as large), [x, z, turn]; at z -1.36 somebody is 2.2 m away, and x / z is the tangent to the side.
 */

/** Waiting at the left under the word; before the eyes, boy and girl; under the cards; mother resting, beside a piece on the line, between two sets of clothes, at the door, in the dry under the roof. */
const WB = [-0.8, -1.72, 0.45], WG = [-0.5, -1.88, 0.3], FB = [-0.33, -1.36, 0.12], FG = [0.26, -1.36, -0.1], GB = [0.0, -1.95, 0], GG = [0.5, -1.95, -0.15], HB = [-0.5, -1.38, 0.25], HG = [-0.14, -1.42, 0.05], MO = [0.9, -1.98, -0.3], MB = [0.6, -1.32, -0.42], MM = [0.27, -1.34, -0.15], DOOR = [2.25, -2.55, -0.6], ROOF = [1.72, -2.6, -0.5];

export const END = {
  boy: [[-0.3, -1.33, 0.12], [-0.36, -1.36, 0.85], [-0.6, -1.66, 0.5], GB, [-0.4, -1.44, 0.3], GB, GB, FB, GB, FB, GB, [-0.45, -1.5, 0.15]],
  girl: [[0.26, -1.33, -0.1], [0.56, -1.36, -0.85], [0.02, -1.36, 0], GG, [0.4, -1.44, -0.3], GG, GG, FG, GG, FG, GG, [0.1, -1.5, 0]],
  ma: [[0.9, -1.78, -0.3], [0.12, -2.05, 0], [0.56, -2.05, -0.2], MO, [0.0, -1.42, 0], MO, MO, MO, MO, MO, MO, [0.8, -1.72, -0.35]],
};
export const START = { boy: [-0.54, -1.2, 0.2], girl: [0.7, -1.2, -0.25], ma: [0.14, -2.6, Math.PI - 0.12] };

const toGame = (T, from, to) => [[T.yours - 0.5, ...from], [T.yours + 0.45, ...to]], toDoor = (T, from) => [[T.yours - 0.9, ...from], [T.yours + 0.6, ...DOOR], [T.len - 1.5, ...DOOR], [T.len - 0.1, ...MO]];
/** From where the last step ended to the waiting place, and at the change before the eyes. */
const wearsB = (T, to = FB) => [[0.1, 0, 0, 0], [1.0, ...WB], [T.c0 - 0.45, ...WB], [T.c0 + 0.75, ...to]], wearsG = (T, to = FG) => [[0.05, 0, 0, 0], [1.1, ...WG], [T.c0 - 0.15, ...WG], [T.c0 + 0.8, ...to]];
export const WAYS = {
  boy: [
    () => [[1.55, ...START.boy], [2.6, ...END.boy[0]]],
    (T) => [...wearsB(T, [-0.36, -1.36, 0.12]), [T.c1 + 0.05, -0.36, -1.36, 0.12], [T.c1 + 0.35, ...END.boy[1]]],
    (T) => [[0.1, 0, 0, 0], [1.1, ...WB], [T.c0 + 0.2, ...WB], [T.c0 + 0.8, ...END.boy[2]]],
    (T) => [...wearsB(T, [-0.3, -1.36, 0.1]), [T.c1 + 1.3, -0.3, -1.36, 0.1], [T.c1 + 1.7, -0.3, -1.36, 0.85], [T.c1 + 2.9, -0.3, -1.36, 0.85], ...toGame(T, [-0.3, -1.36, 0.2], GB)],
    (T) => [[0.5, 0, 0, 0], [1.35, ...WB], [T.c1 - 0.05, ...WB], [T.c1 + 0.95, ...END.boy[4]]],
    (T) => [...wearsB(T), ...toGame(T, FB, GB)],
    (T) => [[0.05, 0, 0, 0], [0.75, ...HB], [T.c0 - 0.1, ...HB], [T.c0 + 0.6, ...FB], ...toGame(T, FB, GB)],
    () => [[0.1, 0, 0, 0], [0.8, ...FB]],
    (T) => [...wearsB(T), ...toGame(T, FB, GB)],
    (T) => [[T.name + 0.75, 0, 0, 0], [T.name + 1.6, ...FB]],
    (T) => [...wearsB(T), ...toGame(T, FB, GB)],
    () => [[0.2, 0, 0, 0], [0.95, ...END.boy[11]]],
  ],
  girl: [
    () => [[1.5, ...START.girl], [2.35, ...END.girl[0]]],
    (T) => [[0.1, 0, 0, 0], [1.15, ...WG], [T.c0 + 0.1, ...WG], [T.c0 + 0.85, 0.0, -1.78, 1.2], [T.c1 + 0.3, ...END.girl[1]]],
    (T) => [...wearsG(T, END.girl[2])],
    (T) => [[0.1, 0, 0, 0], [1.15, ...WG], [T.c0 - 0.1, ...WG], [T.c0 + 0.7, -0.1, -1.78, 0.8], [T.c1 + 0.2, 0.24, -1.36, -0.2], [T.c1 + 1.3, 0.24, -1.36, -0.2], [T.c1 + 1.7, 0.24, -1.36, -0.85], [T.c1 + 2.9, 0.24, -1.36, -0.85], ...toGame(T, [0.24, -1.36, -0.2], GG)],
    (T) => [[0.5, 0, 0, 0], [1.4, ...WG], [T.c1 - 0.35, ...WG], [T.c1 + 0.35, 0.1, -1.95, 1.3], [T.c1 + 0.95, ...END.girl[4]]],
    (T) => [...wearsG(T), ...toGame(T, FG, GG)],
    (T) => [[0.05, 0, 0, 0], [0.75, ...HG], [T.c0, ...HG], [T.c0 + 0.7, ...FG], ...toGame(T, FG, GG)],
    () => [[0.15, 0, 0, 0], [0.85, ...FG]],
    (T) => [...wearsG(T), ...toGame(T, FG, GG)],
    (T) => [[T.name + 0.6, 0, 0, 0], [T.name + 1.45, ...FG]],
    (T) => [...wearsG(T), ...toGame(T, FG, GG)],
    () => [[0.35, 0, 0, 0], [1.0, ...END.girl[11]]],
  ],
  ma: [
    () => [[1.0, ...START.ma], [1.7, 0.14, -2.6, 0.2], [2.0, 0.14, -2.6, 0.2], [3.4, ...END.ma[0]]],
    (T) => [[0.05, 0, 0, 0], [0.7, ...MB], [T.c0 - 0.05, ...MB], [T.c0 + 0.85, ...END.ma[1]]],
    (T) => [[0.1, 0, 0, 0], [0.6, 0.5, -1.86, 0.2], [1.1, ...MB], [T.c0 - 0.05, ...MB], [T.c0 + 0.9, ...END.ma[2]]],
    (T) => [[0.05, 0, 0, 0], [0.85, ...MB], [T.c0 - 0.05, ...MB], [T.c0 + 0.95, -0.02, -2.2, 0], ...toDoor(T, [-0.02, -2.2, 0])],
    (T) => [[0.1, 0, 0, 0], [0.9, 0.74, -1.34, -0.45], [T.c0 - 0.05, 0.74, -1.34, -0.45], [T.c0 + 0.85, ...END.ma[4]]],
    (T) => [[0.2, 0, 0, 0], [1.1, ...MM], [T.c0 - 0.05, ...MM], [T.c0 + 0.85, ...MO], ...toDoor(T, MO)],
    (T) => [[T.act - 3.0, 0, 0, 0], [T.act - 1.9, 0.38, -1.32, -0.2], [T.c0, 0.38, -1.32, -0.2], [T.c0 + 0.7, 0.74, -1.72, -0.6], ...toDoor(T, [0.74, -1.72, -0.6])],
    () => [[0, 0, 0, 0], [0.5, ...MO]],
    (T) => [[0.05, 0, 0, 0], [0.9, 0.66, -1.34, -0.42], [T.c0 - 0.05, 0.66, -1.34, -0.42], [T.c0 + 0.75, ...MO], ...toDoor(T, MO)],
    () => [[0.2, 0, 0, 0], [0.9, ...MO]],
    (T) => [[0.3, 0, 0, 0], [1.7, ...ROOF], ...toDoor(T, ROOF)], // (into the dry, and not behind the umbrella)
    () => [[0.1, 0, 0, 0], [1.2, ...END.ma[11]]],
  ],
};
/** The bell under the edge of the roof, the snowman, the clothes of summer, winter and rain in the last step (as they are on the line), the ball between the two. */
export const BELL = [1.0, 1.52, -1.46], HEAP = [0.72, 0.35, -1.78], SHOWN = [-0.07, 0.175, 0.6], BALL = { boy: [-0.185, -1.27], girl: [0.32, -1.27] };
/** How far a piece hangs to the side of where poshak-acts.js has it in a headset, step by step: so that no piece covers mother's face or the word. */
export const ASIDE = { first: { tee: -0.05, frock: -0.15 }, 0: { frock: -0.066, kurta: -0.117 }, 1: { frock: -0.066, kurta: -0.117 }, 4: { silk: -0.01 }, 5: { shirt: -0.01, shorts: -0.01, shirtG: 0.034, skirt: 0.034 }, 6: { check: 0.1, cotton: 0.03 }, 8: { sweater: -0.045, capG: -0.136, mitten: -0.16, mittenG: -0.24 } };
