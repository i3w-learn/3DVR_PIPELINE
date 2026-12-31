/** Who is in "How we send news and talk" (khabar.js), how they stand, and where they look over time. (log: people.) Registers nothing. */
import { mix, smooth } from './khabar-stuff.js';

export const WHO = ['mithi', 'nani', 'dakiya'];
/** Half the way between the feet, and how long a foot is. */
export const HALF = { mithi: 0.055, nani: 0.07, dakiya: 0.09 }, FOOT = { mithi: 0.155, nani: 0.21, dakiya: 0.248 }, C = 'child';
/** Somebody who stands still: both feet under them, the toes a little out. */
export const stand = (who, x, y, z, yaw = 0) => ({ x, y, z, yaw, air: 0, much: 0, swing: 0, feet: [1, -1].map((s) => ({ x: x + Math.cos(yaw) * s * HALF[who], y, z: z - Math.sin(yaw) * s * HALF[who], yaw: yaw + s * 0.16, pitch: 0 })) });
/** Where somebody looks over time: `keys` are [second, where]. */
export const eyesTo = (t, keys) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) if (t < keys[i + 1][0]) return { mixed: [keys[i][1], keys[i + 1][1], smooth((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))] }; return keys.at(-1)[1]; };
/** Turns a point round the upright axis by `yaw` and puts it at [x, y, z]. */
export const put3 = ([x, y, z], yaw, [a, b, c]) => [x + a * Math.cos(yaw) + c * Math.sin(yaw), y + b, z - a * Math.sin(yaw) + c * Math.cos(yaw)];
export const line = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
