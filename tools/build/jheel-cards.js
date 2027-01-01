// The ten round pictures on the cards of the game "Light the lamps" in the lesson "Day and night" (app/src/builders/jheel-khel.js),
// on one sheet of 4 x 3:
//   app/assets/textures/jheel_cards.jpg
// They are photographs of the lesson's own place and things: its sun, its moon, a lamp on the lake, the lake by day and by
// night, the two asleep, the ball, the kite. Rain and rainbow are painted over the lake.
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/jheel-cards.js        (ONLY=sun,moon: only these, into the sheet that is there)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/jheel_cards.jpg', CELL = 320, BIG = 960, ACROSS = 4, DOWN = 3;
/** Far out over the water, so that nothing near stands in the picture. */
const LAKE = [-1.2, 0.7, -9.2];
/** One each. `step`, `t`: when; `hour`: a held hour; `from`, `to`: where one looks from and at (`sky`: degrees to the side and up instead); `wide`: how many degrees; `only`: what is seen of the near things. */
const PICTURES = [
  { name: 'sun', step: 'sun', t: 5, hour: 0.052, from: LAKE, sky: [-27.6, 9.0], wide: 17, only: ['lake'], rich: 1.9 },
  { name: 'moon', step: 'moon', t: 6, hour: 1.61, from: LAKE, sky: [-12, 20.4], wide: 14, only: ['lake'] },
  { name: 'lamp', step: 'stars', t: 6, hour: 1.5, lamp: 0, wide: 32, only: ['lake', 'lamps'] },
  { name: 'day', step: 'day', t: 6, hour: 0.17, from: LAKE, sky: [-10, 12.5], wide: 62, only: ['lake'], rich: 1.6 },
  { name: 'night', step: 'stars', t: 6, hour: 1.575, from: LAKE, sky: [-10, 12.5], wide: 62, only: ['lake'] },
  { name: 'rain', step: 'day', t: 6, hour: 0.3, from: LAKE, sky: [-10, 12.5], wide: 62, only: ['lake'], over: 'rain' },
  { name: 'rainbow', step: 'day', t: 6, hour: 0.3, from: LAKE, sky: [-8, 14], wide: 62, only: ['lake'], over: 'rainbow', rich: 1.5 },
  { name: 'sleep', step: 'sleep', t: 5.6, faces: true, wide: 30 },
  { name: 'ball', step: 'sun', t: 6, hour: 0.2, ball: true, wide: 30 },
  { name: 'kite', step: 'day', t: 7, hour: 0.3, kite: true, wide: 20, only: ['kite'], rich: 1.4 },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=evs-nur-day-night&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(3000);
const plan = JSON.parse(await page.evaluate(() => document.querySelector('[jheel]').components.jheel.data.plan));
const go = async (act, t, hour) => {
  const step = plan.steps.findIndex((s) => s.act === act) + 1; for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate(({ seconds, hour: h }) => { document.querySelector('[jheel]').components.jheel.held = h; const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, { seconds: t, hour }); await page.waitForTimeout(900);
};
const shoot = ({ picture, BIG }) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[jheel]').components.jheel, { renderer, object3D: live } = c.el.sceneEl, V = THREE.Vector3, RAD = Math.PI / 180, hidden = [], hide = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } }, inside = (o, k) => { for (let q = o; q; q = q.parent) if (q === k) return true; return false; };
  const near = { lake: [c.water.mesh], lamps: [c.lamps.glow.mesh, ...c.lamps.bowls], kite: [c.kite.kite] }, keep = picture.only?.flatMap((n) => near[n]); if (keep) c.set.traverse((o) => { if (o.isMesh && !keep.some((k) => inside(o, k))) hide(o); }); c.words.all.forEach((w) => hide(w.group)); c.game.cards.forEach((q) => hide(q.group)); hide(c.game.bubble.mesh); if (!picture.only?.includes('lamps') && picture.only) c.lamps.bowls.forEach(hide);
  let from = new V(...(picture.from ?? [0, 0, 0])), to = new V(); if (picture.sky) { const [a, e] = picture.sky.map((v) => v * RAD); to.set(from.x + Math.sin(a) * Math.cos(e) * 20, from.y + Math.sin(e) * 20, from.z - Math.cos(a) * Math.cos(e) * 20); }
  if (picture.lamp !== undefined) { c.lamps.bowls[picture.lamp].getWorldPosition(to); to.y += 0.09; from.copy(to).add(new V(0, 0.42, 1.45)); } if (picture.ball) { c.ball.mesh.getWorldPosition(to); from.copy(to).add(new V(-0.35, 0.3, 0.75)); } if (picture.kite) { c.kite.kite.getWorldPosition(to); to.y -= 0.35; from.copy(c.sky.group.position).lerp(to, 0.2); }
  if (picture.faces) { const p = new V(); c.kids.both.forEach((w) => { w.head.getWorldPosition(p); to.addScaledVector(p, 0.5); }); to.y += 0.02; to.z += 0.2; from.copy(to).add(new V(-0.35, 0.55, 2.2)); }
  const cam = new THREE.PerspectiveCamera(picture.wide, 1, 0.05, 400); cam.position.copy(from); cam.lookAt(to); cam.updateMatrixWorld(true); const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(live, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); hidden.forEach((o) => { o.visible = true; }); return url;
};
/** Rain: heavy drops out of one dark cloud. A rainbow: seven soft bows. */
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const RAIN = () => { let s = ''; for (let i = 0; i < 46; i += 1) { const x = 120 + 720 * some(i, 1), y = 420 + 470 * some(i, 2), r = 11 + 7 * some(i, 3); s += `<path d="M${x} ${y - r * 3.1} C${x + r * 0.5} ${y - r * 1.4} ${x + r} ${y - r * 0.7} ${x + r} ${y} A${r} ${r} 0 1 1 ${x - r} ${y} C${x - r} ${y - r * 0.7} ${x - r * 0.5} ${y - r * 1.4} ${x} ${y - r * 3.1}Z" fill="#6db7ea" stroke="#e8f6ff" stroke-width="3"/>`; } const puffs = [[250, 300, 120], [390, 225, 150], [560, 215, 165], [710, 295, 125], [480, 320, 150], [330, 335, 110], [620, 335, 120]]; return `<svg width="960" height="960" xmlns="http://www.w3.org/2000/svg">${s}<g fill="#4e5b6e">${puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y + 14}" r="${r}"/>`).join('')}</g><g fill="#8794a8">${puffs.map(([x, y, r]) => `<circle cx="${x - 8}" cy="${y - 14}" r="${r * 0.9}"/>`).join('')}</g><g fill="#a5b1c4">${puffs.slice(0, 4).map(([x, y, r]) => `<circle cx="${x - 22}" cy="${y - 34}" r="${r * 0.66}"/>`).join('')}</g></svg>`; };
const BOW = () => `<svg width="960" height="960" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke-width="31" opacity="0.92">${['#e5382f', '#f58a24', '#fbd535', '#49b649', '#2f8fd8', '#3d4fb5', '#7d3fa8'].map((h, i) => `<circle cx="480" cy="720" r="${440 - i * 29}" stroke="${h}"/>`).join('')}</g></svg>`;
const parts = [], only = process.env.ONLY?.split(',');
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; await go(picture.step, picture.t, picture.hour); const url = await page.evaluate(shoot, { picture, BIG }); let shot = Buffer.from(url.split(',')[1], 'base64');
  if (picture.rich) shot = await sharp(shot).modulate({ saturation: picture.rich, brightness: 0.9 }).toBuffer(); if (picture.over === 'rain') shot = await sharp(await sharp(shot).modulate({ saturation: 0.35, brightness: 0.62 }).toBuffer()).composite([{ input: Buffer.from(RAIN()) }]).png().toBuffer(); if (picture.over === 'rainbow') { /* it stands behind the wood and the water: only over the sky */ const sky = await sharp(Buffer.from(BOW())).extract({ left: 0, top: 0, width: 960, height: 640 }).blur(2.2).png().toBuffer(); shot = await sharp(shot).composite([{ input: sky, left: 0, top: 0 }]).png().toBuffer(); }
  parts.push({ input: await sharp(shot).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % ACROSS) * CELL, top: Math.floor(i / ACROSS) * CELL }); console.log(picture.name);
}
await browser.close(); const size = { width: CELL * ACROSS, height: CELL * DOWN }, ground = only && fs.existsSync(OUT) ? sharp(await sharp(OUT).toBuffer()) : sharp({ create: { ...size, channels: 3, background: '#ffffff' } }); fs.writeFileSync(OUT, await ground.composite(parts).jpeg({ quality: 88 }).toBuffer()); console.log(OUT);
