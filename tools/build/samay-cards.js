// The six small pictures of the game in "What time is it? O'clock" (app/src/builders/samay-khel.js), on one sheet:
//   app/assets/textures/samay_cards.webp
// Above, 512 x 384 each: waking up, sleeping, playing. Below, round, 512 x 512 each: the moon, school, lunch.
// They are photographs of the lesson itself. The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/samay-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/samay_cards.webp', W = 1200, H = 900, FOCAL = H / 2 / Math.tan((40 * Math.PI) / 180);

/** One picture each: step, second, the eye beside / above / before `of` (a place in the square, worked out in the page), what is in the middle, and how many metres high it is. */
const PICTURES = [
  { name: 'wake', step: 6, at: 2.92, of: 'c.state.girl.at', eye: [0.30, 0.80, 1.55], mid: [0.06, 0.73, 0], tall: 1.12 },
  { name: 'sleep', step: 10, at: 5.2, of: 'c.state.girl.at', eye: [0.22, 1.05, 1.45], mid: [0.22, 0.50, 0], tall: 0.84 },
  { name: 'play', step: 9, at: 2.52, of: 'c.state.girl.at', eye: [-0.12, 0.85, 1.5], mid: [-0.14, 0.80, 0], tall: 1.12 },
  { name: 'moon', step: 10, at: 5.2, sky: true, tall: 118 },
  { name: 'school', step: 7, at: 4.35, of: 'c.state.girl.at', eye: [0.05, 0.95, 1.35], mid: [0.05, 0.98, 0], tall: 0.80 },
  { name: 'lunch', step: 8, at: 3.1, of: 'c.state.things.lunch.at', eye: [0.0, 0.42, 0.62], mid: [0.01, 0.04, -0.02], tall: 0.36, lunch: true },
];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2 })).newPage(); page.setDefaultTimeout(30000); page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=math-ukg-time-oclock&review=1&lang=en`, { waitUntil: 'load' });
await page.waitForFunction(() => document.querySelector('#position')?.textContent && document.querySelector('[samay]')?.components?.samay?.tower?.dial?.numbers); await page.click('[data-action="pause"]'); await page.waitForTimeout(1500);
const cells = {}; let step = 1;
/* lunch comes last, because what stands there is laid out for its picture */
for (const p of [...PICTURES].sort((a, b) => (a.lunch ? 1 : 0) - (b.lunch ? 1 : 0) || a.step - b.step)) {
  if (p.lunch) while (step > p.step) { await page.evaluate(() => document.querySelector('[data-action="back"]').click()); await page.waitForTimeout(250); step = await page.evaluate(() => Number(document.querySelector('#position').textContent.split('/')[0])); }
  while (step < p.step) { await page.evaluate(() => document.querySelector('[data-action="next"]').click()); await page.waitForTimeout(250); step = await page.evaluate(() => Number(document.querySelector('#position').textContent.split('/')[0])); }
  const spot = await page.evaluate(async (p) => {
    const stage = document.querySelector('#stage'), c = document.querySelector('[samay]').components.samay, pause = (x) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused: x } })), wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    for (const e of document.body.querySelectorAll('*')) if (!e.closest('a-scene') && !e.contains(document.querySelector('a-scene'))) e.style.visibility = 'hidden';
    c.words.show = () => { for (const b of [...c.words.all, c.words.own]) b.mesh.visible = false; }; delete c.look; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: p.step - 1 } })); pause(false); window.__ahead += p.at * 1000; pause(true); await wait();
    if (p.sky) { /* from a little further back, over the roof of her home */ c.look = [-0.3, 1.5, 6.4]; await wait(); const m = c.day.moonTo; return [m.x / -m.z, m.y / -m.z]; } const at = new Function('c', `return ${p.of}`)(c); if (p.lunch) { const show = c.saman.show.bind(c.saman); c.saman.show = (s, ...more) => { const [x, y, z] = at; show({ ...s, lunch: { ...s.lunch, at, lid: [x - 0.10, y + 0.05, z - 0.15], tilt: [0.95, 0.2], roti: [] } }, ...more); c.saman.roti.forEach((r, n) => { r.visible = true; r.matrix.compose(new THREE.Vector3(x + 0.075, y + 0.085, z + 0.005), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.95, 0.25, n ? Math.PI - 0.35 : -0.35)), new THREE.Vector3(0.62, 0.62, 0.62)); r.matrixWorldNeedsUpdate = true; }); }; for (const g of [c.girl.group, c.boy.group]) g.scale.multiplyScalar(1e-4); } c.look = p.eye.map((v, q) => v + at[q]); await wait(); if (c.now.i !== p.step - 1) throw new Error(`step ${c.now.i + 1}, not ${p.step}`); return [0, 0];
  }, p);
  const far = p.sky ? 1 : p.eye[2] - p.mid[2], mid = p.sky ? [W / 2 + spot[0] * FOCAL, H / 2 - spot[1] * FOCAL] : [W / 2 + ((p.mid[0] - p.eye[0]) / far) * FOCAL, H / 2 - ((p.mid[1] - p.eye[1]) / far) * FOCAL], tall = p.sky ? p.tall : (p.tall / far) * FOCAL, wide = PICTURES.indexOf(p) < 3 ? (tall * 4) / 3 : tall;
  const left = Math.max(0, Math.min(W - wide, mid[0] - wide / 2)), top = Math.max(0, Math.min(H - tall, mid[1] - tall / 2)), shot = await page.screenshot({ clip: { x: left, y: top, width: Math.min(W, wide), height: Math.min(H, tall) } }); cells[p.name] = shot;
}
await browser.close();
const parts = []; for (const [n, p] of PICTURES.entries()) {
  const high = n < 3 ? 384 : 512, y = n < 3 ? 0 : 384; let one = await sharp(cells[p.name]).resize(512, high, { fit: 'cover' }).modulate({ brightness: 1.06, saturation: 1.08 }).png().toBuffer();
  if (n > 2) one = await sharp(one).composite([{ input: Buffer.from('<svg width="512" height="512"><circle cx="256" cy="256" r="240" fill="none" stroke="#fffaf0" stroke-width="34"/><circle cx="256" cy="256" r="252" fill="none" stroke="#8a5a34" stroke-width="12"/></svg>') }]).png().toBuffer();
  parts.push({ input: one, left: (n % 3) * 512, top: y });
}
await sharp({ create: { width: 1536, height: 896, channels: 3, background: '#fff4dc' } }).composite(parts).webp({ quality: 88 }).toFile(OUT); console.log(OUT);
