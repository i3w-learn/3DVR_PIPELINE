#!/usr/bin/env node
/**
 * The pictures on the cards of "3D shapes" (app/src/builders/thos-khel.js), one row: app/assets/textures/thos_cards.webp
 *
 * They are photographs of the lesson's own five blocks, taken in the lesson's own light. The order is NAMES in thos-khel.js.
 *
 * The app must be running, and Google Chrome is needed:
 *   PORT=5888 node tools/serve.js      and then      BASE=http://localhost:5888/app/ node tools/build/thos-cards.js
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), CELL = 320, BIG = 960, BASE = process.env.BASE ?? 'http://localhost:5888/app/';
/** How each is turned [down to the child, round], how much of it is seen (metres), and the ground behind it. */
const PICTURES = { cube: [0.5, 0.62, 0.50, '#a9c9b4'], cuboid: [0.5, -0.5, 0.68, '#e3c58e'], sphere: [0.3, 0.6, 0.42, '#8fb4cf'], cylinder: [0.52, 0.3, 0.46, '#e6b9a0'], cone: [0.34, 0.5, 0.48, '#e3cf96'] };
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.goto(`${BASE}?role=teacher&lesson=math-ukg-3d-shapes&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => { const c = document.querySelector('[thos]')?.components.thos; return c?.here && !c.dark && document.querySelector('#position')?.textContent; }, null, { timeout: 90000 }); await page.click('[data-action="pause"]'); await page.waitForTimeout(1500);
const cells = []; for (const [kind, how] of Object.entries(PICTURES)) {
  const url = await page.evaluate(([kind, [tip, yaw, high, tint], BIG]) => {
    const c = document.querySelector('[thos]').components.thos, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = (...a) => new THREE.Vector3(...a), m = c.M[kind], was = [], keep = new Set(); for (let p = m; p; p = p.parent) keep.add(p); m.visible = true; m.userData.u.whole.value = 0; m.userData.u.seen.value.fill(0); m.userData.u.lit.value.fill(0); m.userData.u.cut.value.set(0, 0, 0); m.scale.setScalar(1); m.position.set(0, 2.2, -0.9); m.quaternion.setFromEuler(new THREE.Euler(tip, yaw, 0, 'XYZ'));
    const sift = (o) => { for (const q of o.children) { if (q.isLight || q.target) continue; if (keep.has(q)) { if (q !== m) sift(q); } else { let light = false; q.traverse((x) => { if (x.isLight) light = true; }); if (!light && q.visible) { q.visible = false; was.push(q); } } } }; sift(live); const back = live.background, fog = live.fog; live.background = new THREE.Color(tint); live.fog = null; c.set.updateMatrixWorld(true);
    const size = c.set.scale.x, at = c.set.localToWorld(V(0, 2.2, -0.9)), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / 1.5) * 180) / Math.PI, 1, 0.05, 50); cam.position.copy(at).add(V(0, 0, 1.5 * size)); cam.lookAt(at); cam.updateMatrixWorld(true); const s = renderer.getSize(new THREE.Vector2()), r = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.render(live, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(r); renderer.setSize(s.x, s.y, false); live.background = back; live.fog = fog; for (const q of was) q.visible = true; return url;
  }, [kind, how, BIG]); cells.push(await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).png().toBuffer());
}
await browser.close(); const file = path.join(TEXTURES_DIR, 'thos_cards.webp'); await sharp({ create: { width: CELL * cells.length, height: CELL, channels: 3, background: '#fff' } }).composite(cells.map((input, i) => ({ input, left: i * CELL, top: 0 }))).webp({ quality: 88 }).toFile(file); console.log(file);
