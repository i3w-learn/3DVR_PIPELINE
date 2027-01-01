#!/usr/bin/env node
/**
 * Take the seven photographs for the rounds of "व्यंजन" (app/src/builders/kumhaar-khel.js): each thing alone on the potter's wheel before a plain ground, in the light of the lesson.
 *
 *   PORT=8080 node tools/serve.js &   node tools/build/kumhaar-cards.js http://localhost:8080     writes app/assets/textures/kumhaar_cards.webp (3 by 3 cells of 400 by 300)
 *
 * The things are the lesson's own models; who made each stands in raw/textures/kumhaar.meta.json.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { ROOT } from '../lib/paths.js';

const require = createRequire(path.join(ROOT, 'package.json')), { chromium } = require('playwright-core'), sharp = require('sharp'), at = process.argv[2] ?? 'http://localhost:8080';
/** [step, second, the middle of the picture on the screen, how wide]: in the order of ASK in kumhaar-jagah.js. */
const SHOTS = JSON.parse(process.env.SHOTS ?? 'null') ?? [[6, 2.75, 806, 300, 400], [16, 2.3, 806, 262, 470], [24, 3.6, 812, 318, 440], [38, 1.35, 806, 268, 440], [53, 1.45, 803, 318, 450], [58, 3.0, 812, 325, 440], [65, 3.8, 803, 272, 470]];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 })).newPage(); await page.addInitScript(() => { const r = performance.now.bind(performance); window.ahead = 0; performance.now = () => r() + window.ahead; });
  await page.goto(`${at}/app/?role=teacher&lesson=hin-ukg-vyanjan&review=1&lang=hi`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent); await page.click('[data-action="pause"]'); await page.waitForTimeout(1500); const cells = [];
  for (const [i, [step, t, x, y, wide]] of SHOTS.entries()) {
    await page.evaluate(([n, sec]) => { const s = document.querySelector('#stage'), p = (v) => s.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused: v } })); s.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: n - 1 } })); p(false); window.ahead += sec * 1000; p(true); }, [step, t]);
    await page.waitForTimeout(400); await page.waitForFunction(() => { const c = document.querySelector('#kumhaar')?.components?.kumhaar ?? [...document.querySelectorAll('[id]')].map((e) => e.components?.kumhaar).find((k) => k?.plan); window.K = c; return c?.now && c.cheez.ready(c.plan.steps[c.now.i].word); });
    await page.evaluate(() => { const { K } = window, keep = [K.onWheel, K.wheel.group, K.shade.mesh]; for (const o of [...K.set.children]) if (!keep.includes(o)) K.set.remove(o); K.setHour = 0.3; K.el.sceneEl.object3D.background = new THREE.Color('#dcc89c'); for (const e of document.querySelectorAll('body > *:not(a-scene)')) e.style.visibility = 'hidden'; }); await page.waitForTimeout(500);
    const h = wide * 0.75, shot = await page.screenshot({ clip: { x: x - wide / 2, y: y - h / 2, width: wide, height: h } }); cells.push({ input: await sharp(shot).resize(400, 300).toBuffer(), left: (i % 3) * 400, top: Math.floor(i / 3) * 300 });
  }
  await sharp({ create: { width: 1200, height: 900, channels: 3, background: '#dcc89c' } }).composite(cells).webp({ quality: 86 }).toFile(path.join(ROOT, 'app/assets/textures/kumhaar_cards.webp'));
} finally { await b.close(); }
