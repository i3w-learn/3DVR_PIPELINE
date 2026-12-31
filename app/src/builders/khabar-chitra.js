/**
 * Where on one sheet (textures/khabar_prints.webp) each thing of "How we send news and talk" (khabar.js) has what is printed, written or photographed on it: the
 * child's letter, the plate of the post box, the dial, what the telephones and the computer show, the pages of the newspaper. (chitra: picture.) What is on them
 * is made by tools/build/khabar-prints.js, which reads the same list. Each: [name, wide, high] in pixels. Registers nothing.
 */
export const WIDE = 2048, CELLS = [['letter', 640, 440], ['plate', 340, 250], ['dial', 400, 400], ['mobile0', 250, 520], ['mobile1', 250, 520], ['laptop', 640, 410], ['paper1', 600, 800], ['paper2', 600, 800], ['scale', 360, 200]];
/** Laid out in rows: { name: [x, y, wide, high] }. */
export const placed = (list) => { const at = {}; let x = 6, y = 6, row = 0; for (const [name, w, h] of list) { if (x + w + 6 > WIDE) { x = 6; y += row + 10; row = 0; } at[name] = [x, y, w, h]; x += w + 10; row = Math.max(row, h); } return at; };
