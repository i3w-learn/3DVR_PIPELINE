/**
 * Where everything has its place in "व्यंजन" (kumhaar.js), in the metres of the yard: the eye is over [0, EYE, 0] and looks along -z. (jagah: place.)
 *
 * There is ONE view for all 71 steps; nothing ever moves the child. On a wide screen all stands side by side: the big clay tile, grandmother with her brush, the
 * potter's wheel with the word under it, the girl, over her the shelf with its 33 niches. A headset sees less to the sides, so there the same things
 * stand closer round the middle and the shelf hangs higher. Registers nothing.
 */
export const EYE = 1.1;
/** The seven rows of the alphabet, as they stand on the shelf. */
export const ROWS = ['कखगघङ', 'चछजझञ', 'टठडढण', 'तथदधन', 'पफबभम', 'यरलव', 'शषसह'].map((r) => [...r]), LETTERS = ROWS.flat();
/** The colour of each row: [the paint, its dark side]. Each is deep enough to be read on pale clay. */
export const HUES = [['#cf1420', '#7c0910'], ['#0d50c8', '#062c74'], ['#0b8a3e', '#044a20'], ['#b3128c', '#650850'], ['#6321b8', '#350f69'], ['#007a88', '#00424b'], ['#b83600', '#702204']];
export const rowOf = (n) => { let k = n; for (const [r, row] of ROWS.entries()) { if (k < row.length) return [r, k]; k -= row.length; } return [0, 0]; };
export const hueOf = (n) => HUES[rowOf(n)[0]];
/** The low platform on which all of it stands. */
export const DECK = { x0: -3.05, x1: 2.75, z0: -2.95, z1: -1.38, high: 0.10 };
/**
 * `tile`: the middle of the clay tile, `em`: how large its letter; `wheel`: the potter's wheel, `top` its height, `size` how large a thing may be on it; `word`: the middle of the word on
 * its front; `dadi`, `meena`: where they stand [x, y, z, turn], `aside`: where grandmother stands behind the wheel while the row of a group or three tiles need the room; `shelf`: the middle of
 * the shelf; `row`: the letters of a group side by side; `three`: the tiles of a round; `photo`: the picture over them [x, y, z, wide]; `near`: how far a letter without a thing comes; `down`: how far the look goes down.
 */
const D = DECK.high;
export const FLAT = { down: 0.155, tile: [-1.36, 1.21, -1.78], em: 1.56, wheel: [0.66, D, -1.78], top: 0.62, size: 1, word: [0.60, 0.405, -1.29], dadi: [-0.30, D, -2.02, 0.12], aside: [0.56, D, -2.40, -0.10], meena: [1.67, D, -1.68, -0.42], shelf: [2.47, 1.86, -2.50, 0], shelfSize: 0.79, row: { x: -0.845, y: 0.405, z: -1.42, gap: 0.092, em: 0.56, span: 1.98 }, three: { x: -0.86, y: 0.455, z: -1.40, gap: 0.62, em: 0.50 }, photo: [-1.36, 1.27, -1.70, 1.04], near: [0.46, -0.08, 0.50] };
export const WORN = { down: 0, tile: [-0.84, 1.20, -1.70], em: 1.30, wheel: [0.74, D, -1.80], top: 0.62, size: 0.86, word: [0.70, 0.405, -1.31], dadi: [0.04, D, -2.03, 0.12], aside: [0.76, D, -2.45, -0.10], meena: [1.74, D, -1.92, -0.5], shelf: [2.19, 1.90, -2.60, -0.55], shelfSize: 0.74, row: { x: -0.56, y: 0.42, z: -1.46, gap: 0.055, em: 0.50, span: 1.62 }, three: { x: -0.46, y: 0.44, z: -1.44, gap: 0.54, em: 0.44 }, photo: [-0.84, 1.26, -1.62, 0.88], near: [0.24, -0.06, 0.46] };
/** The small question after each group: which letter does this thing begin with? The three letters, the word whose picture is shown. */
export const ASK = [['खरगोश', 'कखग'], ['छाता', 'जचछ'], ['टमाटर', 'टडठ'], ['दरवाज़ा', 'तदन'], ['मछली', 'मबप'], ['रेल', 'लवर'], ['शेर', 'सशह']];
