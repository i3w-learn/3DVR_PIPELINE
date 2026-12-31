/**
 * Where each ornament lies on dharohar_saaj.webp (2048 by 1280), for the mason (dharohar-pathar.js) and for the tool that paints it (tools/build/dharohar-saaj.js).
 * [left, top, wide, high] in dots. No writing is on it but INDIA, MCMXIV and MCMXIX of India Gate. (naqsha: plan.) Registers nothing.
 */
export const SIZE = 2048, TALL = 1280;
export const DOTS = {
  vines: [8, 8, 624, 368], stucco: [648, 8, 624, 368], frieze: [1288, 8, 752, 112], sunburst: [1288, 136, 240, 112], jali: [1544, 136, 240, 240], grille: [1800, 136, 240, 240],
  floralV: [8, 392, 112, 624], floralH: [136, 392, 624, 112], lotus: [136, 520, 624, 112], drum: [136, 648, 624, 112], dado: [136, 776, 304, 240], chevron: [456, 776, 112, 240], panel: [584, 776, 176, 240],
  carved: [776, 392, 1008, 112], fine: [776, 520, 1008, 48], muqarnas: [776, 584, 496, 240], rosette: [1288, 584, 240, 240], clock: [1544, 584, 240, 240], rich: [776, 840, 1008, 112],
  india: [8, 1032, 880, 208], mcm14: [904, 1032, 240, 240], mcm19: [1160, 1032, 240, 240], pierced: [1416, 1032, 496, 112], merlon: [1416, 1160, 496, 112],
};
/** As parts of the picture, seen from below left: [u, v, wide, high]. */
export const saaj = (name) => { const [x, y, w, h] = DOTS[name]; return [x / SIZE, 1 - (y + h) / TALL, w / SIZE, h / TALL]; };
