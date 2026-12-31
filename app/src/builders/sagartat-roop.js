/**
 * The measures of the children's rocket in "Counting back to zero": how wide it is at each height, where one part ends and the next begins. The play
 * (sagartat-rocket.js) builds it from these numbers and tools/build/sagartat-rocket.js paints it with the same ones. In the numbers of the set; 0 is the
 * lower rim of the engine. Registers nothing.
 */
/** [height, radius] of the skin, from the tail to the point. */
export const SKIN = [[0.135, 0.098], [0.17, 0.118], [0.22, 0.139], [0.28, 0.158], [0.34, 0.174], [0.40, 0.187], [0.46, 0.197], [0.53, 0.205], [0.60, 0.210], [0.67, 0.2125], [0.74, 0.2125], [0.81, 0.210], [0.88, 0.205], [0.95, 0.197], [1.02, 0.186], [1.08, 0.173], [1.14, 0.156], [1.20, 0.136], [1.255, 0.114], [1.305, 0.091], [1.35, 0.068], [1.385, 0.048], [1.41, 0.032], [1.425, 0.019]];
export const LOW = SKIN[0][0], HIGH = SKIN.at(-1)[0], TIP = 1.52;
export const radiusAt = (y) => { let i = 0; while (i < SKIN.length - 2 && y > SKIN[i + 1][0]) i += 1; const p = (k) => SKIN[Math.min(SKIN.length - 1, Math.max(0, k))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], t = Math.min(1, Math.max(0, (y - b[0]) / (c[0] - b[0]))), h = c[0] - b[0], m1 = i ? (c[1] - a[1]) / (c[0] - a[0]) * h : c[1] - b[1], m2 = i < SKIN.length - 2 ? (d[1] - b[1]) / (d[0] - b[0]) * h : c[1] - b[1]; return (2 * t ** 3 - 3 * t * t + 1) * b[1] + (t ** 3 - 2 * t * t + t) * m1 + (3 * t * t - 2 * t ** 3) * c[1] + (t ** 3 - t * t) * m2; };
/** The parts from below: hammered copper, painted staves, polished metal, painted nose. Each begins at its height. Brass hoops lie on the borders. */
export const PARTS = { copper: LOW, staves: 0.335, metal: 0.640, nose: 1.045 };
/** The round window: its height, how wide its glass; it looks along +z. */
export const WINDOW = { y: 0.845, glass: 0.074, ring: 0.103 };
export const FINS = [0.62, 2.71, 4.80];
