#!/usr/bin/env node
/**
 * The photographs on the cards of "Land and water forms" (app/src/builders/nazara-khel.js): nine square pieces of the lesson's own pictures of the land (nazara-chitra.js), with its own sky behind.
 *
 *   node tools/build/nazara-cards.js     writes app/assets/textures/nazara_cards.webp (three by three, in the order of CARDS in tools/build/landforms.js)
 */
import sharp from 'sharp';

const RAW = new URL('../../raw/textures/nazara/', import.meta.url).pathname, OUT = new URL('../../app/assets/textures/nazara_cards.webp', import.meta.url).pathname, SIDE = 400, EDGE = 6, ROUND = 26;
/** Middle (degrees to the right, degrees up) and half the width of each piece; `air`: from the picture of the lake from the air. */
const LOOK = [[-2, 7, 13], [44, 2.5, 9], [-20, -11, 9], [88, -3, 9], [-5, -5, 8.5], [-59, -15, 26, 'air'], [-64, -7, 13], [-62, -7.5, 7], [-118, -1, 11]];
const pano = sharp(`${RAW}drishya.png`, { limitInputPixels: false }), air = sharp(`${RAW}jheel.png`, { limitInputPixels: false }), size = async (s) => { const { width, height } = await s.metadata(); return [width, height]; }, P = await size(pano), A = await size(air);
const u = (az) => { const a = Math.abs(az), s = a < 125 ? a * 0.0064 : 0.8 + (a - 125) * 0.0036363636; return 0.5 + 0.5 * s * Math.sign(az); }, clip = (v, a, b) => Math.min(b, Math.max(a, v)), tiles = [];
for (const [i, [az, el, half, from]] of LOOK.entries()) {
  const [W, H] = from ? A : P, X = from ? (a) => 0.5 + (a + 50) / 112 : u, Y = from ? (e) => (30 - e) / 56 : (e) => (22 - e) / 48, left = Math.round(clip(X(az - half), 0, 1) * W), right = Math.round(clip(X(az + half), 0, 1) * W), y0 = Y(el + half) * H, y1 = Y(el - half) * H, top = Math.round(clip(y0, 0, H - 1)), low = Math.round(clip(y1, 1, H)), inner = SIDE - EDGE * 2, high = Math.round((inner * (low - top)) / (y1 - y0));
  const piece = await (from ? air : pano).clone().extract({ left, top, width: right - left, height: low - top }).resize(inner, high, { fit: 'fill' }).modulate({ saturation: 1.12, brightness: 1.06 }).png().toBuffer(), horizon = Math.round((inner * (el + half)) / (2 * half)), sky = Buffer.from(`<svg width="${inner}" height="${inner}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f9fe0"/><stop offset="1" stop-color="#c3def3"/></linearGradient></defs><rect width="${inner}" height="${Math.max(1, clip(horizon + 4, 1, inner))}" fill="url(#g)"/></svg>`), mask = Buffer.from(`<svg width="${inner}" height="${inner}"><rect width="${inner}" height="${inner}" rx="${ROUND}" fill="#fff"/></svg>`);
  const card = await sharp({ create: { width: inner, height: inner, channels: 4, background: '#c3def3' } }).composite([{ input: sky }, { input: piece, top: inner - high, left: 0 }]).png().toBuffer(); tiles.push({ input: await sharp(card).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer(), left: (i % 3) * SIDE + EDGE, top: Math.floor(i / 3) * SIDE + EDGE });
}
await sharp({ create: { width: SIDE * 3, height: SIDE * 3, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles).webp({ quality: 86 }).toFile(OUT); console.log('nazara_cards.webp');
