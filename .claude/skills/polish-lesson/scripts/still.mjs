// Exact stills of chosen moments, for a busy machine where shoot.mjs drifts.
// It holds the lesson paused and moves the page's own clock forward to each moment, so a picture
// "at 4.2 s" is the lesson at 4.2 s however slow the machine is. Use it to check timing against
// the voice, and for the pictures you deliver. (shoot.mjs is still the quick way to see every step.)
// Run from the root of the repo or of a worktree:
//   node <kit>/scripts/still.mjs <base> <lesson> <outdir> "<step>:<t>,<t>;<step>:<t>" [lang]
//   e.g. node <kit>/scripts/still.mjs http://localhost:4700/app/ eng-lkg-story-lion-mouse out "2:1.5,4;10:2.9,3.6,4.2" hi
// Steps must be given in rising order. Writes s02-a.jpg, s02-b.jpg, s10-a.jpg ... into <outdir>.
// It works for scenes that time themselves from the step's start (the usual way here). If a picture
// looks frozen at the step's first moment, that scene is driven some other way: use shoot.mjs for it.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright-core');
const [base, id, out, spec, lang = 'en'] = process.argv.slice(2);
if (!base || !id || !out || !spec) { console.log('usage: still.mjs <base> <lesson> <outdir> "<step>:<t>,<t>;<step>:<t>" [lang]'); process.exit(1); }
await fs.mkdir(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errors = new Set();
page.on('pageerror', (e) => errors.add(String(e.message).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) errors.add(m.text().slice(0, 300)); });
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${base}?role=teacher&lesson=${id}&review=1&lang=${lang}`, { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 90000 });
await page.click('[data-action="pause"]');
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
await sleep(1500);
let at = 1;
for (const one of spec.split(';').map((x) => x.trim()).filter(Boolean)) {
  const [stepText, timesText] = one.split(':');
  const step = Number(stepText);
  while (at < step) { await page.click('[data-action="next"]'); at += 1; await sleep(150); }
  let k = 0;
  for (const t of timesText.split(',').map(Number)) {
    await page.evaluate((seconds) => {
      const stage = document.querySelector('#stage');
      const pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } }));
      const index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1;
      stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } }));
      pause(false); window.__ahead += seconds * 1000; pause(true);
    }, t);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await page.screenshot({ path: path.join(out, `s${String(step).padStart(2, '0')}-${'abcdefghijklmnopqrstuvwxyz'[k]}.jpg`), type: 'jpeg', quality: 85 });
    k += 1;
  }
}
if (errors.size) console.log('ERRORS', [...errors].join('\n'));
console.log('done');
await browser.close();
