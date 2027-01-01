#!/usr/bin/env node
/**
 * Takes the photographs of "Anusvar and Chandrabindu": seven of the things its words name, awake, on the roof of the lesson itself, and lays them on one sheet:
 * app/assets/textures/munder_photos.webp (four by two, in the order of PHOTOS). They are shown on the answer cards (munder-khel.js) and on the two cloths of step 14 (munder-kapde.js).
 *
 *   node tools/build/munder-cards.js http://localhost:5875/app/        the app must be served; needs Chrome
 */
import path from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const LESSON = 'hin-ukg-anusvar-chandrabindu', W = 384, H = 320, base = process.argv[2] ?? 'http://localhost:4989/app/';
/** Which step, how many seconds after the thing woke, how wide the picture is at the thing (metres), how far beside and above its middle one looks; who may be in it; the hour. */
const PHOTOS = [['angoor', 3, 0.6, 0.98, [0.02, 0.05]], ['patang', 4, 3.6, 2.0, [0, 0]], ['bandar', 5, 4.0, 1.75, [0, 0.12]], ['chaand', 9, 4.4, 60, [0, 4], false, 0.85], ['oont', 10, 3.4, 4.9, [0.1, 0.32], false, 0.8], ['saanp', 11, 4.4, 1.56, [0.03, 0.34], false, 0.8], ['shankh', 6, 2.4, 1.25, [-0.15, 0.02], true]];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), p = await (await b.newContext({ viewport: { width: 960, height: 800 }, deviceScaleFactor: 1 })).newPage();
await p.addInitScript(() => { const real = performance.now.bind(performance); window.ahead = 0; performance.now = () => real() + window.ahead; }); await p.goto(`${base}?role=teacher&lesson=${LESSON}&review=1&lang=en`, { waitUntil: 'load' }); await p.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await p.click('[data-action="pause"]'); await p.waitForTimeout(3000);
const parts = []; let at = 1; for (const [name, step, sec, wide, [dx, dy], folk, hour = 0.42] of [...PHOTOS].sort((x, y) => x[1] - y[1])) {
  while (at < step) { await p.evaluate(() => document.querySelector('[data-action="next"]').click()); at += 1; await p.waitForTimeout(200); }
  await p.evaluate(({ sec, folk, hour }) => { const c = document.querySelector('[munder]').components.munder, st = document.querySelector('#stage'), pause = (paused) => st.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; c.peek = { alone: !folk, plain: true, hour }; st.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.ahead += (c.plan.steps[index].at.en.on + sec) * 1000; pause(true); }, { sec, folk, hour });
  const frames = () => p.evaluate(() => new Promise((r) => { let n = 6; const f = () => { n -= 1; if (n) requestAnimationFrame(f); else r(); }; f(); })); await frames();
  await p.evaluate(({ wide, dx, dy }) => { const c = document.querySelector('[munder]').components.munder, T = AFRAME.THREE, scene = document.querySelector('a-scene'), eye = scene.camera.getWorldPosition(new T.Vector3()), q = c.folk.localToWorld(new T.Vector3(...c.thingAt)), far = q.distanceTo(eye), el = scene.camera.el; q.x += dx; q.y += dy; el.setAttribute('look-controls', 'enabled', false); el.setAttribute('camera', 'fov', (2 * Math.atan(wide / 2 / far) * 180) / Math.PI / 1.0); el.object3D.rotation.set(Math.atan2(q.y - eye.y, Math.hypot(q.x - eye.x, q.z - eye.z)), -Math.atan2(q.x - eye.x, eye.z - q.z), 0, 'YXZ'); for (const e of document.querySelectorAll('body *')) if ((!e.closest('a-scene') && !e.querySelector('a-scene')) || /^(BUTTON|DIV)$/.test(e.tagName) && e.closest('a-scene')) e.style.visibility = 'hidden'; }, { wide, dx, dy }); await frames();
  const shot = await p.screenshot({ type: 'png' }); parts[PHOTOS.findIndex((x) => x[0] === name)] = await sharp(shot).extract({ left: 0, top: 0, width: 960, height: 800 }).resize(W, H, { fit: 'cover' }).toBuffer();
}
await b.close(); const info = await sharp({ create: { width: W * 4, height: H * 2, channels: 3, background: '#6d5a78' } }).composite(parts.map((input, i) => ({ input, left: (i % 4) * W, top: Math.floor(i / 4) * H }))).webp({ quality: 86 }).toFile(path.join(TEXTURES_DIR, 'munder_photos.webp')); console.log(`munder_photos.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
