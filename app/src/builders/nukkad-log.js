/** Who is in "Places around us" (nukkad.js), how they stand, and where they look over time. (log: people.) Registers nothing. */
import { clamp01, mix, smooth } from './nukkad-stuff.js';

export const WHO = ['chinni', 'nana', 'bunty', 'maa', 'sipahi', 'dakiya', 'daktar', 'banker', 'guddi', 'monu', 'gopu', 'raahi', 'didi'];
/** Half the way between the feet, and how long a foot is. */
export const HALF = { chinni: 0.055, bunty: 0.056, maa: 0.07, nana: 0.082, sipahi: 0.095, dakiya: 0.09, banker: 0.09, daktar: 0.075, guddi: 0.055, monu: 0.056, gopu: 0.056, raahi: 0.09, didi: 0.07 }, FOOT = { chinni: 0.155, bunty: 0.16, maa: 0.21, nana: 0.235, sipahi: 0.248, dakiya: 0.248, banker: 0.248, daktar: 0.215, guddi: 0.155, monu: 0.16, gopu: 0.16, raahi: 0.248, didi: 0.21 }, C = 'child';
/** Somebody who stands still: both feet under them, the toes a little out. */
export const stand = (who, x, y, z, yaw = 0) => ({ x, y, z, yaw, air: 0, much: 0, swing: 0, feet: [1, -1].map((s) => ({ x: x + Math.cos(yaw) * s * HALF[who], y, z: z - Math.sin(yaw) * s * HALF[who], yaw: yaw + s * 0.16, pitch: 0 })) });
/** Where somebody looks over time: `keys` are [second, where]. */
export const eyesTo = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) if (t < keys[i + 1][0]) return { mixed: [keys[i][1], keys[i + 1][1], smooth((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))] }; return keys.at(-1)[1]; };
/** How far something has driven that comes, slows down and stops: from `a` to `b` between two seconds. */
export const drives = (t, from, to, a, b) => { const k = clamp01((t - from) / (to - from)); return mix(a, b, 1 - (1 - k) ** 2.2); };
/** Turns a point round the upright axis by `yaw` and puts it at [x, y, z]. */
export const put3 = ([x, y, z], yaw, [a, b, c]) => [x + a * Math.cos(yaw) + c * Math.sin(yaw), y + b, z - a * Math.sin(yaw) + c * Math.cos(yaw)];
