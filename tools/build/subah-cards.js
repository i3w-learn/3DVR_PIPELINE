#!/usr/bin/env node
/**
 * The small pictures on the cards of "Action words": each of the ten actions as the lesson itself shows it, nearer.
 *
 *   node tools/build/subah-cards.js [http://localhost:PORT/app/]     writes app/assets/textures/subah_cards.webp      (needs the app server and Google Chrome)
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.argv[2] ?? 'http://localhost:5673/app/', W = 384, H = 272, COLS = 4, ROWS = 3;
/** Each: step, second, who is in the middle, how high that is (metres over the ground), how high the picture is there (metres), how far to the right, from how far. The order is that of `ACTS` in subah-khel.js. */
const PICTURES = [[2, 3.02, 'raju', 0.52, 1.02], [3, 1.98, 'mini', 0.74, 1.18], [4, 1.3, 'raju', 0.52, 1.02], [5, 2.36, 'raju', 0.66, 0.80, 0.32], [6, 2.4, 'mini', 1.00, 0.78, -0.06], [7, 2.7, 'duck', 0.08, 0.60, 0.05, 1.7], [8, 1.92, 'bird', 0.60, 0.64, 0.08], [9, 2.4, 'raju', 0.60, 0.54], [10, 3, 'raju', 0.15, 0.56, -0.14], [11, 2.4, 'mini', 0.60, 0.64, 0.05]];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 960 } }); p.on('pageerror', (e) => console.log('page:', e.message)); await p.addInitScript(() => { const real = performance.now.bind(performance); window.ahead_ = 0; performance.now = () => real() + window.ahead_; });
  await p.goto(`${BASE}?role=teacher&lesson=eng-ukg-action-words&review=1&lang=en`); await p.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await p.click('[data-action="pause"]'); await p.waitForTimeout(1500); await p.addStyleTag({ content: 'body > *:not(a-scene) { visibility: hidden !important }' });
  const cells = []; for (const [step, t, who, y, tall, u = 0, far = 2.4] of PICTURES) {
    await p.evaluate(async ({ step, t, who, y, tall, u, far }) => { const c = document.querySelector('[subah]').components.subah, stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), frame = () => new Promise((r) => requestAnimationFrame(r)); c.look = null; c.words.root.visible = c.game.root.visible = false; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: step - 1 } })); pause(false); window.ahead_ += t * 1000; pause(true); await frame(); await frame(); const s = c.state, a = s.view.yaw ?? 0, q = s.people[who]?.stand ?? (who === 'duck' ? [s.duck.at[0], 0, s.duck.at[1]] : s.bird.at); c.look = { at: [q[0] + u * Math.cos(a) - far * Math.sin(a), y, q[2] + u * Math.sin(a) + far * Math.cos(a)], yaw: a, zoom: (1.678 * far) / (tall / 0.7), sky: 0.5 }; await frame(); await frame(); await frame(); }, { step, t, who, y, tall, u, far });
    /* a wide window keeps its zoom: 0.7 of its height is the card */ const shot = await p.screenshot({ type: 'png' }), m = await sharp(shot).metadata(), h = Math.round(m.height * 0.7 * Math.min(1, (m.width / m.height) / (16 / 9)) / Math.min(1, (m.width / m.height) / (16 / 9))), w = Math.round((h * W) / H); cells.push(await sharp(shot).extract({ left: Math.round((m.width - w) / 2), top: Math.round((m.height - h) / 2), width: w, height: h }).resize(W, H).modulate({ brightness: 1.05, saturation: 1.05 }).toBuffer());
  }
  const out = await sharp({ create: { width: W * COLS, height: H * ROWS, channels: 3, background: '#cfe3d6' } }).composite(cells.map((input, i) => ({ input, left: (i % COLS) * W, top: Math.floor(i / COLS) * H }))).webp({ quality: 88, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'subah_cards.webp')); console.log(`subah_cards.webp ${out.width}x${out.height} ${Math.round(out.size / 1024)} KB`);
} finally { await b.close(); }
