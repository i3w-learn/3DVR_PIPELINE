/** How the lion holds himself (vanraj-lion.js tells what the numbers mean). */
import { PAW } from './vanraj-lion-form.js';

const F = PAW.under * PAW.fore, H = PAW.under * PAW.hind;
/** On his belly like a king, the fore paws before him, the head high. */
export const LIE = { hip: [0.06, 0.33, -0.86], hipRoll: 0.12, chest: [0, 0.47, 0.2], chestRoll: 0, sag: -0.02, head: [0, 1.1, 0.5], turn: [0.04, 0, 0], fl: [0.27, F, 0.92, 0.05, 0, 0], fr: [-0.27, F, 0.86, -0.05, 0, 0], curl: 0, curlR: 0, hl: [0.52, H, -0.3, 0.12], hr: [-0.5, H, -0.34, -0.1], heel: 0, knee: [0.75, 0.5, 1], elbow: [0.3, -0.35, -1], tail: [[0.1, 0.1, -1.4], [0.5, 0.07, -1.6], [0.96, 0.06, -1.3], [1.06, 0.13, -0.8]], wag: 0.05 };
/** Asleep: his chin on his two crossed paws. (A paw laid over the nose reads as a trunk.) */
export const SLEEP = { hip: [0.02, 0.29, -0.84], hipRoll: 0.42, chest: [0, 0.35, 0.16], chestRoll: 0.16, sag: -0.02, head: [0.05, 0.5, 0.64], turn: [0.12, 0.62, -0.1], fl: [0.5, F, 0.98, -1.0, 0, 0], fr: [0.02, F, 0.95, 0.3, 0, 0], curl: 0, curlR: 0, hl: [0.62, H, -0.24, 0.3], hr: [-0.3, H, -0.4, -0.1], heel: 0, knee: [0.9, 0.35, 1], elbow: [1, -0.5, -0.4], tail: [[0.12, 0.08, -1.4], [0.46, 0.06, -1.62], [0.9, 0.06, -1.5], [1.2, 0.06, -1.22]], wag: 0.012 };
/** He sits up, tall. */
export const SIT = { hip: [0, 0.36, -0.42], hipRoll: 0, chest: [0, 0.82, 0.06], chestRoll: 0, sag: -0.02, head: [0, 1.46, 0.34], turn: [0.1, 0, 0], fl: [0.27, F, 0.44, 0.1, 0, 0], fr: [-0.26, F, 0.36, -0.1, 0, 0], curl: 0, curlR: 0, hl: [0.42, H, 0.1, 0.25], hr: [-0.42, H, 0.06, -0.25], heel: 0, knee: [0.6, 0.6, 1], elbow: [0.2, 0, -1], tail: [[0.1, 0.12, -0.95], [0.45, 0.07, -1.12], [0.86, 0.08, -0.9], [1.05, 0.22, -0.62]], wag: 0.06 };
/** On all four. */
export const STAND = { hip: [0, 0.86, -0.66], hipRoll: 0, chest: [0, 0.86, 0.3], chestRoll: 0, sag: -0.03, head: [0, 1.22, 0.86], turn: [0.14, 0, 0], fl: [0.25, F, 0.42, 0.04, 0, 0], fr: [-0.25, F, 0.34, -0.04, 0, 0], curl: 0, curlR: 0, hl: [0.19, H, -0.62, 0], hr: [-0.19, H, -0.72, 0], heel: 1, knee: [0.15, 0, 1], elbow: [0.1, 0, -1], tail: [[0, 0.7, -1.2], [0.04, 0.42, -1.34], [0.1, 0.24, -1.46], [0.16, 0.3, -1.66]], wag: 0.1 };
/** The great stretch of a cat: behind high, chest low, both forelegs far before him. */
export const STRETCH = { hip: [0, 0.84, -0.66], hipRoll: 0, chest: [0, 0.44, 0.26], chestRoll: 0, sag: -0.05, head: [0, 0.68, 0.82], turn: [0.1, 0, 0], fl: [0.24, F, 1.06, 0.05, 0, 0], fr: [-0.24, F, 1.1, -0.05, 0, 0], curl: 0, curlR: 0, hl: [0.22, H, -0.6, 0.05], hr: [-0.22, H, -0.68, -0.05], heel: 1, knee: [0.15, 0, 1], elbow: [0.35, 0.2, -1], tail: [[0.02, 1.0, -1.16], [0.1, 1.26, -1.28], [0.22, 1.48, -1.18], [0.3, 1.56, -0.98]], wag: 0.05 };
// Each elbow may point its own way; mostly both do the same.
for (const pose of [LIE, SLEEP, SIT, STAND, STRETCH]) pose.elbowR = [...pose.elbow];
