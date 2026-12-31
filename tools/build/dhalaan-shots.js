/** From where the eight album pictures of "Naming words" are taken (dhalaan-album.js): step, second, how the child is turned there, what is before the eye. */
const TURN = [0.10, -0.36, 0.14, 0.02, 0.30, -0.50, 0.80, 0.42, 1.06], PX = 1000 / 2 / Math.tan((40 * Math.PI) / 180);
/** `deep`, `side`, `high`: the middle of the picture; `far`: how far before it the eye stands; `size`: how many metres the picture shows. */
const shot = (step, t, deep, side, high, far, size, more = {}) => { const w = TURN[step - 1] + (more.round ?? 0), s = Math.sin(TURN[step - 1]), c = Math.cos(TURN[step - 1]), x = s * deep + c * side, z = -c * deep + s * side; return { step, t, turn: w, at: [x - Math.sin(w) * far, high, z + Math.cos(w) * far], wide: (PX * size) / far, ...more }; };
export const VIEWS_FOR_PICTURES = [
  shot(2, 2.6, 2.36, 0.02, 1.27, 1.0, 0.68, { hide: ['gauri'] }), shot(3, 3.35, 2.34, 0.10, 1.30, 1.0, 0.68, { hide: ['gauri'] }), shot(4, 5.2, 2.9, 0.92, 0.88, 1.9, 1.95, { hide: ['gauri'] }), shot(5, 3.4, 1.47, 0.24, 0.47, 1.1, 0.80, { hide: ['gauri'] }),
  shot(6, 3.9, 6.6, -0.35, 1.95, 6.0, 5.2, { hide: ['gauri'] }), shot(7, 3.4, 5.6, 0.25, 1.75, 5.0, 4.4, { hide: ['gauri'] }), shot(8, 4.6, 1.68, 0.20, 0.36, 1.2, 0.86, { hide: ['gauri'] }), shot(9, 6.4, 1.75, 0.24, 0.32, 1.3, 0.80, { hide: ['gauri', 'moti'] }),
];
