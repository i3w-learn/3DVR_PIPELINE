// The four small pictures on the answer cards of "This and that" (app/src/builders/kinara-khel.js), side by side on one sheet:
//   app/assets/textures/kinara_cards.webp
// Photographs of the lesson itself: a hand that lies on the boat (this), a finger that points at the far boat (that), a hand among the shells (these), a finger that points at the ships (those).
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then      BASE=http://localhost:5333/app/ node tools/build/kinara-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/kinara_cards.webp', W = 344, H = 246;
/** Step, second, and the piece of the picture 1280 wide: left, top, width. */
const PICTURES = [{ step: 2, t: 4.2, at: [214, 205, 290] }, { step: 3, t: 4.2, at: [430, 58, 490] }, { step: 6, t: 4.6, at: [384, 316, 364] }, { step: 7, t: 4.2, at: [345, 84, 420] }];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=eng-ukg-this-that&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2000);
const cells = []; for (const [n, { step, t, at: [left, top, width] }] of PICTURES.entries()) {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click('[data-action="next"]'); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(400);
  const shot = await page.screenshot({ clip: { x: left, y: top, width, height: (width * H) / W } }); cells.push({ input: await sharp(shot).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).sharpen({ sigma: 0.6 }).toBuffer(), left: n * W, top: 0 });
}
await sharp({ create: { width: W * cells.length, height: H, channels: 3, background: '#a9c6cf' } }).composite(cells).webp({ quality: 86 }).toFile(OUT); console.log(OUT); await browser.close();
