/**
 * The way of the sun over the lake of "Day and night" (jheel.js), the same for the lesson and for the tool that makes the
 * far mountains (tools/build/jheel-land.js): the mountains know for every spot when the sun reaches it and when it leaves it.
 *
 * The child looks south. So the sun rises on the left, climbs and goes on to the right, as it does. It comes up beside the rooster and goes
 * down in the open between the rooster and the children, each time over free water in a low place of the ridge; the snows stand between the two.
 * `s`: 0 as it comes up, 1 as it goes down; before 0 and after 1 it is below the ridge.
 */
const RAD = Math.PI / 180;
/** A soft line through [degrees, value]; `soft` 0: straight from one to the next. */
export const curve = (list, soft = 1) => (a) => { if (a <= list[0][0]) return list[0][1]; for (let i = 0; i < list.length - 1; i += 1) if (a < list[i + 1][0]) { const k = (a - list[i][0]) / (list[i + 1][0] - list[i][0]); return list[i][1] + (list[i + 1][1] - list[i][1]) * (k + (k * k * (3 - 2 * k) - k) * soft); } return list.at(-1)[1]; };
/** As `curve`, but without a corner, and never past its places. */
export const gliding = (list) => { const slope = (n) => { if (n <= 0 || n >= list.length - 1) return 0; const u = (list[n][1] - list[n - 1][1]) / (list[n][0] - list[n - 1][0]), v = (list[n + 1][1] - list[n][1]) / (list[n + 1][0] - list[n][0]); return u * v <= 0 ? 0 : (2 * u * v) / (u + v); }, m = list.map((_, n) => slope(n)); return (a) => { if (a <= list[0][0]) return list[0][1]; for (let i = 0; i < list.length - 1; i += 1) if (a < list[i + 1][0]) { const w = list[i + 1][0] - list[i][0], k = (a - list[i][0]) / w, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * list[i][1] + (k3 - 2 * k2 + k) * w * m[i] + (3 * k2 - 2 * k3) * list[i + 1][1] + (k3 - k2) * w * m[i + 1]; } return list.at(-1)[1]; }; };
/** How far to the side the sun is seen at each `s`. */
const SIDE = gliding([[-0.25, -36], [0, -29.5], [0.062, -26.9], [0.137, -26.2], [0.2, -21.5], [0.3, -15.5], [0.6, -11.8], [0.85, -9.6], [1, -8.6], [1.25, -7]]);
/** How high it stands in the first half of the day: in the third step (0.09 to 0.14) it stays low in free sky, under the row of cards that asks for it, with its road on the water; then it climbs. */
const RISE = gliding([[0.03, 4.26], [0.062, 9.6], [0.1, 10.8], [0.137, 11.4], [0.165, 14.4], [0.22, 27], [0.3, 43.5], [0.4, 53.9], [0.5, 56.8]]);
/** Degrees to the side (left is less than 0) and degrees up, as it is seen. */
export function sunAt(s) { const k = Math.min(1.25, Math.max(-0.25, s)), day = Math.sin(Math.PI * k); return { az: SIDE(k), el: k < 0 || k > 1 ? 58 * day * 0.5 - 1.2 : k > 0.03 && k < 0.5 ? RISE(k) : 58 * day - 1.2 }; }
/** Where its light comes from: further to the side than it is seen, so that hills, trees and faces have a light and a dark side. */
export function lightAt(s) { const { az, el } = sunAt(s); return { az: az * mixed(s), el }; }
const mixed = curve([[0, 1.55], [0.15, 2.6], [0.6, 3.2], [0.9, 3.0], [1, 1.8]]);
/** A direction, for degrees to the side and up: x to the right, y up, z towards us. */
export const toward = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)];
/** What part of the round the far picture covers: degrees to the side, degrees down and up. */
export const FAR_VIEW = { side: 80, low: -2.5, high: 19 };
/** When a spot gets and loses the sun is kept as a number between these two. */
export const DAY_FROM = -0.08, DAY_TO = 1.08;
/** How far off the other shore is, in metres, for each side; and how high the eyes are over the water. */
export const SHORE = curve([[-80, 46], [-60, 62], [-44, 105], [-30, 190], [-15, 250], [0, 270], [14, 230], [22, 185], [34, 110], [46, 64], [60, 40], [80, 34]]), OVER_WATER = 1.42;
