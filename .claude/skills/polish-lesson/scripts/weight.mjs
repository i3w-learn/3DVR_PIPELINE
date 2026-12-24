// How heavy is each step of a lesson to draw? Opens the lesson paused, moves the page's clock to five
// moments of every step, and reads the renderer's own count of triangles and draw calls, with the
// shadow pass counted in. Guide: every step under about 120,000 triangles and 150 draw calls.
//   node weight.mjs <base> <lesson id> [lang]        (run from the worktree root)
//   e.g. node "$KIT/scripts/weight.mjs" http://localhost:4801/app/ evs-lkg-professions
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(process.cwd(), 'package.json'));
const { chromium } = require('playwright-core');
const [base, id, lang = 'en'] = process.argv.slice(2);
if (!base || !id) { console.error('usage: node weight.mjs <base> <lesson id> [lang]'); process.exit(2); }
const index = JSON.parse(await fs.readFile('app/lessons/index.json', 'utf8')).lessons;
const lesson = JSON.parse(await fs.readFile(path.join('app/lessons', index[id]), 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${base}?role=teacher&lesson=${id}&review=1&lang=${lang}`, { waitUntil: 'load', timeout: 90000 });
await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 90000 });
await page.click('[data-action="pause"]');
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
await sleep(1200);
// three.js empties its count after the shadow pass, so a plain read gives the main pass only. Count both.
await page.evaluate(() => { const r = document.querySelector('a-scene').renderer; r.info.autoReset = false; const real = r.render.bind(r); window.__w = [0, 0];
  r.render = (...a) => { real(...a); window.__w = [r.info.render.triangles, r.info.render.calls]; r.info.reset(); }; });
let worst = [0, 0, 0, 0];
for (let s = 0; s < lesson.steps.length; s += 1) {
  if (s) { await page.click('[data-action="next"]'); await sleep(150); }
  const long = (lesson.steps[s].duration ?? 6000) / 1000; let tri = 0; let calls = 0;
  for (const t of [0.3, long * 0.25, long * 0.5, long * 0.75, Math.max(0.4, long - 0.3)]) {
    const read = await page.evaluate(async (seconds) => {
      const stage = document.querySelector('#stage');
      const pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } }));
      const at = Number(document.querySelector('#position').textContent.split('/')[0]) - 1;
      stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: at } }));
      pause(false); window.__ahead += seconds * 1000; pause(true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
      return window.__w;
    }, t);
    if (read) { tri = Math.max(tri, read[0]); calls = Math.max(calls, read[1]); }
  }
  console.log(`step ${String(s + 1).padStart(2)}  ${String(tri).padStart(7)} triangles  ${String(calls).padStart(4)} draw calls${tri > 120000 || calls > 150 ? '   <-- over the guide' : ''}`);
  if (tri > worst[0]) { worst[0] = tri; worst[1] = s + 1; } if (calls > worst[2]) { worst[2] = calls; worst[3] = s + 1; }
}
await browser.close();
console.log(`heaviest: ${worst[0]} triangles (step ${worst[1]}), ${worst[2]} draw calls (step ${worst[3]})`);
