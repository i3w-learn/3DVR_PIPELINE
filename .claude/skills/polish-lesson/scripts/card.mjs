// Take a lesson's card picture: one step at one moment, cropped clear of the caption bar, 800x496.
// Run from the root of the repo or of a worktree:
//   node .claude/skills/polish-lesson/scripts/card.mjs <base> <lesson> <out.jpg> [step] [seconds] [left,top,width,height]
// The crop box must keep the 800:496 shape (e.g. 232,100,774,480) and stay above y = 580.
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright-core');
const sharp = require('sharp');
const [base, id, out, stepArg = '1', secondsArg = '5', box = '232,100,774,480'] = process.argv.slice(2);
if (!base || !id || !out) { console.log('usage: card.mjs <base> <lesson> <out.jpg> [step] [seconds] [left,top,width,height]'); process.exit(1); }
const [left, top, width, height] = box.split(',').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
await page.goto(`${base}?role=teacher&lesson=${id}&review=1`, { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 });
await page.click('[data-action="pause"]');
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
await sleep(2500);
for (let i = 2; i <= Number(stepArg); i += 1) { await page.click('[data-action="next"]'); await sleep(150); }
await page.click('[data-action="pause"]');
await sleep(Number(secondsArg) * 1000);
const shot = await page.screenshot({ type: 'png' });
await browser.close();
await sharp(shot).extract({ left, top, width, height }).resize(800, 496).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
const meta = await sharp(out).metadata();
console.log(out, meta.width, meta.height);
