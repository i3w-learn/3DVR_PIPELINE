#!/usr/bin/env node
/**
 * Take the thirty small pictures that peep out of the shelf of "व्यंजन" when a letter there is touched (app/src/builders/kumhaar-chhuo.js): each thing alone on the potter's wheel.
 *
 *   PORT=8080 node tools/serve.js &   node tools/build/kumhaar-small.js http://localhost:8080     writes app/assets/textures/kumhaar_small.webp (6 by 5 cells of 160 by 160)
 *
 * The things are the lesson's own models; who made each stands in raw/textures/kumhaar.meta.json.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { ROOT } from '../lib/paths.js';

const require = createRequire(path.join(ROOT, 'package.json')), { chromium } = require('playwright-core'), sharp = require('sharp'), at = process.argv[2] ?? 'http://localhost:8080';
/** How long after its word each is seen best, where that is not at once after its act; and how wide the square, where the thing is smaller or larger than most. */
const WHEN = { 'खरगोश': 1.3, 'शेर': 1.4, 'हाथी': 1.2, 'पतंग': 0.75 }, WIDE = { 'जहाज़': 430, 'खरगोश': 410, 'भालू': 430, 'ढोल': 420, 'शेर': 420 };
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage(); await page.addInitScript(() => { const r = performance.now.bind(performance); window.ahead = 0; performance.now = () => r() + window.ahead; });
  await page.goto(`${at}/app/?role=teacher&lesson=hin-ukg-vyanjan&review=1&lang=hi`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent); await page.click('[data-action="pause"]'); await page.waitForTimeout(1500); const cells = [];
  const list = await page.evaluate(() => { window.K = [...document.querySelectorAll('[id]')].map((e) => e.components?.kumhaar).find((k) => k?.plan); return window.K.plan.steps.flatMap((s, i) => (s.kind === 'thing' ? [[i + 1, s.at.name.hi, s.word]] : [])); });
  for (const [i, [step, w, word]] of list.entries()) {
    await page.evaluate(([n, sec]) => { const s = document.querySelector('#stage'), p = (v) => s.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused: v } })); s.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: n - 1 } })); p(false); window.ahead += sec * 1000; p(true); }, [step, w + (WHEN[word] ?? 2.0)]);
    await page.waitForTimeout(300); await page.waitForFunction(() => { const c = window.K; return c.now && c.cheez.ready(c.plan.steps[c.now.i].word); }); await page.waitForTimeout(100);
    await page.evaluate(() => { const { K } = window, keep = [K.onWheel, K.wheel.group, K.shade.mesh]; for (const o of [...K.set.children]) if (!keep.includes(o)) K.set.remove(o); K.setHour = 0.3; K.el.sceneEl.object3D.background = new THREE.Color('#e6d5b0'); for (const e of document.querySelectorAll('body > *:not(a-scene)')) e.style.visibility = 'hidden'; }); await page.waitForTimeout(350);
    const wide = WIDE[word] ?? 390, shot = await page.screenshot({ clip: { x: 803 - wide / 2, y: 288 - wide / 2, width: wide, height: wide } }); cells.push({ input: await sharp(shot).resize(160, 160).toBuffer(), left: (i % 6) * 160, top: Math.floor(i / 6) * 160 });
  }
  await sharp({ create: { width: 960, height: 800, channels: 3, background: '#e6d5b0' } }).composite(cells).webp({ quality: 82 }).toFile(path.join(ROOT, 'app/assets/textures/kumhaar_small.webp')); console.log(cells.length, 'pictures');
} finally { await b.close(); }
