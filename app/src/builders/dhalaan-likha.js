/**
 * All that is written or painted on boards in "Naming words" (dhalaan.js): the names over the three doors in Hindi and English, and the letters on the school's wall. Plain colours only, no gradient (Safari). (likha: written.) Registers nothing.
 */
const LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif', TAU = Math.PI * 2;
const text = (c, t, x, y, size, hue, font = LATIN, most = 1e4) => { c.font = font.replace('$', size); const w = c.measureText(t).width; if (w > most) c.font = font.replace('$', Math.floor((size * most) / w)); c.fillStyle = hue; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (font === HINDI) { c.strokeStyle = hue; c.lineWidth = size * 0.035; c.strokeText(t, x, y); } c.fillText(t, x, y); };
/** A name in both letters beside each other. */
const board = (hindi, latin, back, ink, rim = null) => (c, w, h) => { c.fillStyle = back; c.fillRect(0, 0, w, h); if (rim) { c.strokeStyle = rim; c.lineWidth = 7; c.strokeRect(12, 12, w - 24, h - 24); } text(c, hindi, w * 0.265, h * 0.53, h * 0.66, ink, HINDI, w * 0.38); text(c, latin, w * 0.735, h * 0.53, h * 0.60, ink, LATIN, w * 0.40); };
const over = (hindi, latin, back, ink, rim) => (c, w, h) => { c.fillStyle = back; c.fillRect(0, 0, w, h); if (rim) { c.strokeStyle = rim; c.lineWidth = 7; c.strokeRect(12, 12, w - 24, h - 24); } text(c, hindi, w / 2, h * 0.31, h * 0.44, ink, HINDI, w * 0.86); text(c, latin, w / 2, h * 0.73, h * 0.34, ink, LATIN, w * 0.9); };
export const WRITTEN = [
  ['school', 860, 170, board('विद्यालय', 'SCHOOL', '#1f557f', '#fff6dc', '#f6cf73')],
  ['park', 700, 150, board('पार्क', 'PARK', '#1f5b3a', '#fff3cf', '#f0c65a')],
  ['clinic', 700, 130, board('दवाख़ाना', 'CLINIC', '#f6f1e4', '#0c5c30')],
  ['abc', 140, 286, (c, w, h) => { c.fillStyle = '#23402f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a5a2c'; c.lineWidth = 12; c.strokeRect(0, 0, w, h); ['A', 'B', 'C'].forEach((t, i) => text(c, t, w / 2, h * (0.2 + 0.3 * i), h * 0.25, '#fdf6e3')); }],
  ['kakha', 140, 286, (c, w, h) => { c.fillStyle = '#23402f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a5a2c'; c.lineWidth = 12; c.strokeRect(0, 0, w, h); ['अ', 'आ', 'इ'].forEach((t, i) => text(c, t, w / 2, h * (0.2 + 0.3 * i), h * 0.24, '#fdf6e3', HINDI)); }],
];
