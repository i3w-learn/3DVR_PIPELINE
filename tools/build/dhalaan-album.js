#!/usr/bin/env node
/**
 * The eight pictures in the girl's album of "Naming words": photographs of the lesson itself, four by two on one sheet.
 *
 *   PORT=5811 node tools/serve.js &   then   node tools/build/dhalaan-album.js http://localhost:5811
 *
 * writes app/assets/textures/dhalaan_tasveer.webp. The play is held at a moment of a step, the eye is put before what is named (`peek` of dhalaan.js), word and album are left out.
 */
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright-core';

import { VIEWS_FOR_PICTURES as SHOTS } from './dhalaan-shots.js';
import { TEXTURES_DIR } from '../lib/paths.js';

const base = process.argv[2] ?? 'http://localhost:5811', CELL = 256, SIZE = 1000;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await (await browser.newContext({ viewport: { width: SIZE, height: SIZE } })).newPage();
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${base}/app/?role=teacher&lesson=eng-ukg-naming-words&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 1500));
await page.addStyleTag({ content: 'body > *:not(a-scene) { visibility: hidden !important; }' });
const parts = []; let at = 1;
for (const [n, s] of SHOTS.entries()) {
  while (at < s.step) { await page.evaluate(() => document.querySelector('[data-action="next"]').click()); at += 1; await new Promise((r) => setTimeout(r, 150)); }
  await page.evaluate(async (o) => { const st = document.querySelector('#stage'), pause = (paused) => st.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })); st.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: o.step - 1 } })); pause(false); window.__ahead += o.t * 1000; pause(true); const c = [...document.querySelectorAll('[dhalaan]')].map((e) => e.components.dhalaan).find((q) => q.plan); c.peek = { bare: 1, at: o.at, turn: o.turn, hide: o.hide }; for (let i = 0; i < 5; i += 1) await new Promise((r) => requestAnimationFrame(r)); }, s);
  const shot = await page.screenshot({ type: 'png' }), w = Math.round(s.wide), left = Math.round((SIZE - w) / 2 + (s.dx ?? 0)), top = Math.round((SIZE - w) / 2 + (s.dy ?? 0)); parts.push({ input: await sharp(shot).extract({ left, top, width: w, height: w }).resize(CELL, CELL).modulate({ saturation: 1.06 }).sharpen(0.5).toBuffer(), left: (n % 4) * CELL, top: n < 4 ? 0 : CELL });
}
await browser.close(); const file = path.join(TEXTURES_DIR, 'dhalaan_tasveer.webp'), { size } = await sharp({ create: { width: CELL * 4, height: CELL * 2, channels: 3, background: '#888' } }).composite(parts).webp({ quality: 86 }).toFile(file); console.log(`dhalaan_tasveer.webp ${(size / 1024).toFixed(0)} KB`);
