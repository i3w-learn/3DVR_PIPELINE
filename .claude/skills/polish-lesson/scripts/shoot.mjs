// Photograph the steps of one lesson in the flat teacher view (1280x720).
// Run it from the root of the repo or of a worktree (it needs that folder's node_modules):
//   node <kit>/scripts/shoot.mjs <base> <lesson> <outdir> [steps|all] [times]
//   base    e.g. http://localhost:4700/app/
//   steps   e.g. 2,3   or  all
//   times   SECONDS into each step. One list for every step:      1.6,6
//           or a list for a named step, in quotes with spaces:    "1.6,6 7:9,17.5,30 2:0.7,4.3"
//           (step 7 is photographed at 9, 17.5 and 30 s, step 2 at 0.7 and 4.3 s, the rest at 1.6 and 6 s)
// A time at or past the end of its step is moved back inside the step, with a warning: past the end
// the lesson moves on by itself and every later picture would be one step off.
// Writes s01-a.jpg, s01-b.jpg, s02-a.jpg ... into <outdir> (up to ten moments a step).
// The first picture of step 1 can land a little late, because the page is still loading.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright-core');
const [base, id, out, only, timesArg, extra = ''] = process.argv.slice(2);
if (!base || !id || !out) { console.log('usage: shoot.mjs <base> <lesson> <outdir> [steps|all] [times]'); process.exit(1); }
const list = (s) => s.split(',').map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
let every = [1.6, 6];
const own = new Map();
for (const token of (timesArg || '').trim().split(/\s+/).filter(Boolean)) {
  const m = token.match(/^(\d+):(.+)$/);
  if (m) own.set(Number(m[1]), list(m[2])); else every = list(token);
}
const want = only && only !== 'all' ? new Set(only.split(',').map(Number)) : null;
let lengths = [];
try {
  const lesson = await (await fetch(new URL(`lessons/${id}.json`, base))).json();
  lengths = lesson.steps.map((s) => s.duration / 1000);
} catch { console.log('WARNING: could not read the step lengths, so the times are not checked'); }
await fs.mkdir(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)); });
await page.goto(`${base}?role=teacher&lesson=${id}&review=1${extra}`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 });
await page.click('[data-action="pause"]');
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
await sleep(2500);
const total = await page.evaluate(() => Number((document.querySelector('#position')?.textContent ?? '').split('/')[1]) || 0);
for (let i = 1; i <= total; i++) {
  if (i > 1) { await page.click('[data-action="next"]'); await sleep(150); }
  if (want && !want.has(i)) continue;
  let times = own.get(i) ?? every;
  const last = lengths[i - 1] ? lengths[i - 1] - 0.7 : Infinity;
  if (times.some((t) => t > last)) {
    console.log(`WARNING step ${i} is ${lengths[i - 1]} s long: times past ${last.toFixed(1)} s were moved back to ${last.toFixed(1)} s`);
    times = times.map((t) => Math.min(t, last));
  }
  await page.waitForLoadState('networkidle', { timeout: 20000 }).catch(() => {});
  await page.click('[data-action="pause"]'); // run
  let gone = 0;
  for (const [k, t] of times.slice(0, 10).entries()) {
    await sleep(Math.max(0, t - gone) * 1000); gone = t;
    await page.screenshot({ path: path.join(out, `s${String(i).padStart(2, '0')}-${'abcdefghijklmnopqrstuvwxyz'[k]}.jpg`), type: 'jpeg', quality: 72 });
  }
  await page.click('[data-action="pause"]'); // hold
  await sleep(100);
  const at = await page.evaluate(() => Number((document.querySelector('#position')?.textContent ?? '').split('/')[0]) || 0);
  if (at && at !== i) { console.log(`STOPPED: after step ${i} the lesson stood at step ${at}. The pictures of step ${i} may show step ${at}; use shorter times.`); break; }
}
if (errors.length) console.log('ERRORS', [...new Set(errors)].join('\n'));
console.log('done', total, 'steps');
await browser.close();
