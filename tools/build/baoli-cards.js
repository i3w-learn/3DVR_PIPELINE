#!/usr/bin/env node
/**
 * The three pictures on the cards of step 5 of "Simple sentences" (app/src/builders/baoli-khel.js): photographs of the lesson itself, its cat, its sun and its running boy.
 * The app must be running:  PORT=5882 node tools/serve.js &   node tools/build/baoli-cards.js http://localhost:5882     writes app/assets/textures/baoli_cards.webp
 * From left to right as in GAMES.boy of tools/build/sentences.js.
 */
import { createRequire } from 'node:module';
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), home = process.argv[2] ?? 'http://localhost:5882', W = 512, H = 363;
/** Step, second, and which part of the view (1280 x 720): [left, top, width]. */
const SHOTS = [[2, 3.0, [452, 322, 300]], [6, 6.6, [600, 207, 196]], [5, 2.02, [462, 210, 446]]], ORDER = [0, 2, 1];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }); page.on('pageerror', (e) => console.log('page:', e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${home}/app/?role=teacher&lesson=eng-ukg-simple-sentences&review=1&lang=en`); await page.waitForFunction(() => document.querySelector('#position')?.textContent); await page.click('[data-action="pause"]'); await page.waitForTimeout(4000);
const cells = []; let step = 1;
for (const i of ORDER) {
  const [n, t, [left, top, width]] = SHOTS[i]; while (step < n) { await page.click('[data-action="next"]'); step += 1; await page.waitForTimeout(150); }
  await page.evaluate((s) => { const g = document.querySelector('#stage'), z = (paused) => g.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; g.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); z(false); window.__ahead += s * 1000; z(true); }, t); await page.waitForTimeout(900);
  const shot = await page.screenshot({ type: 'png' }); cells[i] = { input: await sharp(shot).extract({ left: left * 2, top: top * 2, width: width * 2, height: Math.round((width * 2 * H) / W) }).resize(W, H).modulate({ saturation: 1.05 }).png().toBuffer(), left: i * W, top: 0 };
}
await browser.close(); const file = path.join(TEXTURES_DIR, 'baoli_cards.webp'); await sharp({ create: { width: 3 * W, height: H, channels: 3, background: '#d9c19a' } }).composite(cells).webp({ quality: 88 }).toFile(file); console.log(path.basename(file), cells.length);
