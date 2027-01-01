/**
 * From where each step of "Sounds around me" (goonj.js) is seen. Ten corners of the yard to listen from: each looks another way into the evening, and the sound comes from the side on
 * which its source really lies; then ten places at the things themselves, as near as a child likes to look (1 to 3 metres). (baithak: where one sits.) Registers nothing.
 */
import { CLOCK, DOOR, FLOOR, PILLAR } from './goonj-ghar.js';
import { GATE0, RAIL_Y, atGate } from './goonj-jagah.js';

export const BLOCK = 0.30;
/** `spot` the eye, `turn` which way it looks; people are told as [to the right, before the eye, turned]. `side` 1: cards and sound on the left, -1: on the right. */
const place = ({ spot: [x, y, z], turn, zoom = 1.85, sky = 0.40, side, dog, how = {}, ...who }) => {
  const c = Math.cos(turn), s = Math.sin(turn), at = ([r, d]) => [x + r * c - d * s, z - r * s - d * c], man = ([r, d, yaw]) => [...at([r * side, d]), turn + yaw * side], f = at([side * -0.95, 2.10]), p = at([side * 0.5, 1.95]), up = dog[3] ?? 0, L = at([-1.75, 3.1]), R = at([1.75, 3.1]);
  return { view: { at: [x, y, z], turn, zoom, sky }, guddi: man(who.guddi), monu: man(who.monu), dog: [...man(dog), up], stone: up ? [...at([dog[0] * side, dog[1] + 0.02]), turn + dog[2] * side] : null, from: [f[0], 1.30, f[1]], cards: side, how, pool: [p[0], 0.9, p[1], 2.1], string: [[L[0], 2.07, L[1]], [R[0], 2.07, R[1]], 0.06], way: (r, d, h) => { const q = at([r, d]); return [q[0], h, q[1]]; } };
};
const A = { guddi: [0.36, 1.98, -0.16], monu: [0.88, 1.92, -0.34], dog: [-0.20, 2.10, 0.12, BLOCK] }, B = { monu: [0.34, 1.90, -0.16], guddi: [0.88, 2.02, -0.34], dog: [-0.24, 2.16, 0.16, BLOCK] }, D = { dog: [0.90, 2.06, -0.30, BLOCK], guddi: [-0.10, 2.02, 0.05], monu: [0.40, 1.90, -0.12] }, LOW = (dog) => dog;
export const LISTEN = {
  doorbell: place({ ...A, spot: [1.62, 1.04, 2.45], turn: -2.43, side: 1, how: { guddi: 'ear', monu: 'ears', dog: 'sit' } }),
  cooker: place({ ...A, spot: [-2.6, 1.04, 3.9], turn: 2.26, side: -1, how: { guddi: 'ear', monu: 'hush', dog: 'sit' } }),
  phone: place({ ...B, spot: [-3.4, 1.04, 3.5], turn: -2.35, side: 1, dog: LOW([-0.22, 2.20, 0.2, BLOCK]), how: { guddi: 'shut', monu: 'ear', dog: 'lift' } }),
  rain: place({ ...D, spot: [0.6, 1.04, 3.3], turn: 2.5, side: -1, how: { guddi: 'hush', monu: 'palm', dog: 'stand' } }),
  horn: place({ ...B, spot: [-0.6, 1.04, 3.1], turn: 2.02, side: 1, how: { guddi: 'ear', monu: 'ears', dog: 'stand' } }),
  bell: place({ ...A, spot: [-2.4, 1.04, 2.9], turn: -2.05, side: -1, how: { guddi: 'shut', monu: 'hush', dog: 'lift' } }),
  clock: place({ ...D, spot: [-3.0, 1.04, 3.3], turn: -2.75, side: 1, how: { guddi: 'ear', monu: 'heads', dog: 'tilt' } }),
  train: place({ guddi: [0.53, 2.18, -0.22], monu: [0.04, 1.90, -0.05], dog: [-0.44, 2.16, 0.25, BLOCK], spot: [PILLAR[0] - 2.29, 1.04, PILLAR[1] - 0.68], turn: -2.2, side: -1, how: { guddi: 'wall', monu: 'hush', dog: 'stand' } }),
  knock: place({ ...A, spot: [-3.9, 1.04, 3.2], turn: -2.95, side: 1, how: { guddi: 'ear', monu: 'shut', dog: 'tilt' } }),
  clap: place({ ...B, spot: [1.7, 1.04, 3.0], turn: 2.85, side: -1, how: { guddi: 'hush', monu: 'ears', dog: 'lift' } }),
};
const gateEye = atGate([-0.06, 1.28, 2.05]), TG = GATE0.yaw + 0.10;
/** `back`, `aside`, `up`: where the eye stands through the lenses, against the flat picture; `word`: where the word stands there. */
export const NAME = {
  doorbell: { view: { at: [-3.17, 1.49, 1.48], turn: 0, zoom: 1.95, sky: 0.49 }, pool: [-2.8, 1.2, 0.2, 2.6], back: -0.20, aside: -0.24, sun: 2.1, front: 0.95, px: [388, 106], word: [-0.32, 1.70, -1.30], near: 0.8 },
  cooker: { view: { at: [1.88, 1.60, 0.78], turn: 0, zoom: 1.78, sky: 0.47 }, pool: [2.5, 1.3, -1.0, 2.3], back: 0.02, aside: -0.05, sun: 2.0, front: 0.9, word: [-0.265, 1.69, -1.38], near: 0.84, most: 0.94 },
  phone: { view: { at: [0.60, 1.28, 1.66], turn: 0, zoom: 1.94, sky: 0.43 }, pool: [0.6, 1.1, 0.3, 1.8], back: -0.06, aside: 0.02, sun: 2.1 },
  rain: { view: { at: [-6.98, 1.00, 2.72], turn: 0, zoom: 1.52, sky: 0.555 }, pool: [-6.3, 0.9, 1.0, 2.2], back: 0, aside: -0.05, sun: 2.6, front: 0.9, rain: true, word: [-0.50, 1.63, -1.36] },
  horn: { view: { at: [-1.85, 1.22, 7.75], turn: -1.90, zoom: 1.62, sky: 0.45 }, pool: [0.9, 0.9, 8.4, 3.2], back: 0, aside: 0.10, sun: 2.9, front: 1.15, px: [965, 104], word: [0.32, 1.66, -1.40] },
  bell: { view: { at: gateEye, turn: TG, zoom: 1.50, sky: 0.435 }, pool: [...atGate([0, 1.2, 0.3]), 2.4], back: 0, aside: -0.24, twist: 0, sun: 2.9, front: 0.8, word: [-0.31, 1.64, -1.40], gate: true },
  clock: { view: { at: [-1.02, FLOOR + 1.32, 1.80], turn: 0, zoom: 1.60, sky: 0.44 }, pool: [-0.95, 1.5, 0.3, 2.0], back: 0.12, aside: 0.13, sun: 2.1, front: 0.9, px: [890, 120], word: [0.43, 1.60, -1.40], stone: [-0.30, 0.44, 0.1, FLOOR] },
  train: { view: { at: [-9.4, RAIL_Y + 1.14, 28.75], turn: -2.08, zoom: 1.40, sky: 0.46 }, pool: [-8.2, RAIL_Y + 0.8, 30.3, 2.4], back: 0, sun: 2.4, front: 0.6, platform: true },
  knock: { view: { at: [DOOR.x - 0.16, FLOOR + 1.16, 1.74], turn: 0, zoom: 1.84, sky: 0.49 }, pool: [-2.4, 1.2, 0.2, 2.2], back: -0.12, aside: -0.31, sun: 2.1, front: 0.95, px: [262, 110] },
  clap: { view: { at: [-0.45, 1.10, 6.10], turn: 0, zoom: 1.55, sky: 0.42 }, pool: [-0.5, 0.9, 4.1, 2.7], back: -0.10, sun: 2.8, front: 0.9, stone: [1.0, 4.12, -0.25], string: true, crowd: true },
};
/** Over the door, between two posts: where the ten little lamps hang. */
export const OVER_DOOR = [[-3.80, 2.36, 2.02], [-1.34, 2.36, 2.02], 0.10];
export const FIRST = { view: { at: [-0.02, 1.12, 5.62], turn: 0, zoom: 1.50, sky: 0.38 }, pool: [0.1, 0.9, 3.7, 2.6], front: 0.95, stone: [1.02, 3.72, -0.28], string: true };
void CLOCK;
