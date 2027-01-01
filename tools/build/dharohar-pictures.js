#!/usr/bin/env node
/**
 * Takes the pictures of the album and of the answer cards of "Monuments of India" in the running lesson itself and puts them on one sheet.
 *
 *   PORT=5881 node tools/serve.js &   node tools/build/dharohar-pictures.js [http://localhost:5881/app/] [folder for the single pictures]
 *
 * Writes app/assets/textures/dharohar_cards.webp (five by four; order: CARDS in tools/build/monuments.js). All are taken of the lesson's own things (dharohar*.js)
 * except the grass: a piece of the photograph grass_color.jpg (ambientCG, CC0). Needs Google Chrome.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { chromium } from 'playwright-core';
import sharp from 'sharp';

const base = process.argv[2] ?? 'http://localhost:5881/app/', keep = process.argv[3] ?? (await fs.mkdtemp(path.join(os.tmpdir(), 'dharohar-'))), W = 400, H = 345; await fs.mkdir(keep, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), page = await browser.newPage({ viewport: { width: 1160, height: 1000 } }); page.on('pageerror', (e) => console.log('page:', e.message));
await page.goto(`${base}?role=teacher&lesson=gk-ukg-monuments&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('[dharohar]')?.components.dharohar.state, null, { timeout: 90000 }); await page.click('[data-action="pause"]'); await page.addStyleTag({ content: 'body > *:not(a-scene), a-scene > :not(canvas):not(.a-canvas) { visibility: hidden !important } canvas { visibility: visible !important }' }); await page.waitForTimeout(1500);
/** name: [step, eyes, turn, how high the view looks up (metres at one metre), opening of the lens in degrees, what stands there instead of the place] */
const SHOTS = {
  taj: [2, [1.3, 1.5, 128], 0, 0.235, 44], minar: [3, [4, 1.5, 104], 0, 0.36, 48], dwar: [4, [13, 1.5, 78], -0.165, 0.28, 44], minara: [5, [46, 1.5, 92], -0.45, 0.28, 44], tat: [6, [6, 0.5, 58], -0.09, 0.17, 46],
  marble: [2, [0, 0.9, 1.75], 0, -0.36, 40, 'marble'], wood: [4, [0, 0.9, 1.9], 0, -0.34, 40, 'wood'], three: [4, [0, 13, 84], 0, 0.17, 44, 'm3'], four: [4, [0, 13, 84], 0, 0.17, 44, 'm4'], five: [4, [0, 13, 84], 0, 0.17, 44, 'm5'],
  sea: [6, [60, 3.5, 60], 2.45, -0.05, 50], forest: [3, [0, 1.6, 12], 0, 0.12, 56, 'forest'], hill: [3, [0, 5, 60], 0, 0.10, 50, 'hill'], bin: [4, [0, 0.95, 1.35], 0, -0.52, 42, 'bin'], floor: [4, [0, 0.75, 0.9], 0, -0.78, 42, 'floor'], water: [2, [0, 1.3, 146], 0, -0.62, 40, 'water'],
};
const ORDER = ['taj', 'minar', 'dwar', 'minara', 'tat', 'marble', 'wood', 'grass', 'three', 'four', 'five', 'sea', 'forest', 'hill', 'bin', 'floor', 'water'];
let step = 1; for (const [name, [n, at, turn, up, lens, what]] of Object.entries(SHOTS).sort((a, b) => a[1][0] - b[1][0])) {
  while (step < n) { await page.evaluate(() => document.querySelector('[data-action="next"]').click()); step += 1; await page.waitForTimeout(400); }
  await page.evaluate(async ([at, turn, up, lens, what]) => {
    const c = document.querySelector('[dharohar]').components.dharohar, B = '/app/src/builders/dharohar-', [{ Mistri }, P, { minaret }, { Hariyali }] = await Promise.all(['mistri', 'pathar', 'minara', 'ped'].map((f) => import(`${B}${f}.js`))), { of } = P;
    if (c.extra) { c.set.remove(c.extra); c.extra = null; } c.peek = { at, turn, empty: true }; const own = c.places.at[c.view.place].g, cam = c.el.sceneEl.camera; own.children.forEach((m) => { m.visible = !what || what === 'water'; });
    if (what) { const g = c.extra = new THREE.Group(), b = new Mistri(), h = new Hariyali(c.places.leaf, [at[0], at[2]], [-0.56, 0.60, 0.62]), KIND = ['neem', 'jamun', 'neem2', 'peepal']; c.set.add(g); c.places.u.farOn.value = 0; const stone = of('#d8c8ac', P.PAVING, 0.9, { m: 1.4 }), lawn = of('#8d9a58', P.GRASS, 0.95), flat = (s, w = 60) => b.quad([-w, 0, w], [w, 0, w], [w, 0, -w], [-w, 0, -w], s);
      const wrapper = (x, y, z) => { c.goods.wrap.geometry && g.add(Object.assign(new THREE.Mesh(c.goods.wrap.geometry, c.places.stuff), {})); const m = g.children.at(-1); m.position.set(x, y, z); m.rotation.y = 0.5; m.scale.setScalar(2.6); };
      if (what === 'marble') { flat(of('#a9674e', P.BLOCKS, 0.86, { m: 1.4 })); const M = of('#efe8de', P.SLAB, 0.35, { m: 1.1 }); b.at([0, 0, 0], 0.5, () => { b.box(0, 0, 0, 0.95, 0.34, 0.6, M, { ao: [0.75, 1] }); b.box(0.04, 0.34, -0.02, 0.8, 0.26, 0.5, M, { ao: [0.8, 1] }); b.shade(0, 0, 0, 0.95, 0.5, 0.6); }); }
      if (what === 'wood') { flat(lawn); const L = of('#9a6a42', P.WOOD, 0.8, { m: 0.7 }), E = of('#d9a974', P.WOOD, 0.8, { m: 0.5 }); for (const [x, y] of [[-0.3, 0.15], [0.02, 0.15], [0.34, 0.15], [-0.14, 0.42], [0.18, 0.42], [0.02, 0.69]]) b.at([x, y, 0], [Math.PI / 2, 0, 0], () => { b.round(0, -0.5, 0, [[0.15, 0], [0.15, 1]], L, { n: 20, cap: E }); for (const r of [0.05, 0.09, 0.13]) b.round(0, 0.5, 0, [[r, 0.002], [r + 0.006, 0.003]], of('#a8743f', P.PLAIN), { n: 20 }); }); b.shade(0, 0, 0, 1, 0.8, 1); }
      if (what[0] === 'm') { const n = Number(what[1]); if (n) { flat(stone, 200); for (let i = 0; i < n; i += 1) b.at([-13 + (i - (n - 1) / 2) * 14.5, 0, -13], 0, () => minaret(b, 1, 1, true)); } }
      if (what === 'forest') { flat(lawn); for (let i = 0; i < 46; i += 1) { const z = 4 - i * 0.8, x = (i % 2 ? 1 : -1) * (2.0 + 9 * ((i * 0.618) % 1)); h.far(KIND[i % 4], x * 1.25, z, 6.4 + ((i * 0.37) % 1) * 2.4, i); } for (let i = 0; i < 120; i += 1) h.tuft(-7 + 14 * ((i * 0.618) % 1), 0, 9 - 14 * ((i * 0.377) % 1), 0.5, i % 5 ? 'grass' : 'fern', i); }
      if (what === 'hill') { flat(lawn, 300); const top = (x, z) => 17 * Math.exp(-((x * x) / 420 + (z * z) / 420)) + 0.5 * Math.sin(x * 0.4) * Math.cos(z * 0.3); b.sheet(40, 60, (u, v) => { const x = (v - 0.5) * 160, z = 40 - u * 110; return [x, top(x, z), z]; }, lawn); for (let i = 0; i < 26; i += 1) { const x = -44 + 88 * ((i * 0.618) % 1), z = 26 - 44 * ((i * 0.377) % 1); h.far(KIND[i % 4], x, z, 5 + ((i * 0.37) % 1) * 1.6, i, { y: top(x, z) - 0.1 }); } b.tube(Array.from({ length: 40 }, (_, i) => { const q = i / 39, x = 14 * Math.sin(q * 7) * (1 - q * 0.8), z = 34 - 33 * q; return [x, top(x, z) - 0.32, z]; }), 0.8, of('#d8bd90', P.GRAVEL), { n: 8 }); }
      if (what === 'bin') { flat(stone); const m = new THREE.Mesh(c.goods.bin.geometry, c.places.stuff); g.add(m); m.scale.setScalar(1.35); wrapper(0, 0.56, 0.02); g.children.at(-1).rotation.set(0.9, 0.5, 0.3); } if (what === 'floor') { flat(stone); wrapper(0, 0.02, 0.0); wrapper(0.26, 0.02, -0.16); } if (what === 'water') { wrapper(0, -0.14, 144.35); g.children.at(-1).scale.setScalar(4.4); };
      if (b.id.length) g.add(b.mesh(c.places.stuff, 'x')); if (what === 'forest' || what === 'hill') h.mesh(g, 'y'); }
    cam.fov = lens; cam.rotation.set(Math.atan(up), 0, 0); cam.updateProjectionMatrix(); cam.parent.updateMatrixWorld(true);
  }, [at, turn, up, lens, what ?? null]);
  await page.waitForTimeout(500); await page.evaluate((lens) => { const c = document.querySelector('[dharohar]').components.dharohar, cam = c.el.sceneEl.camera; cam.fov = lens; cam.updateProjectionMatrix(); }, lens); await page.waitForTimeout(150); await page.screenshot({ path: path.join(keep, `${name}.png`) });
}
await browser.close(); await sharp('app/assets/textures/grass_color.jpg').extract({ left: 100, top: 100, width: 420, height: 362 }).modulate({ brightness: 1.25 }).toFile(path.join(keep, 'grass.png'));
const parts = await Promise.all(ORDER.map(async (n, i) => ({ input: await sharp(path.join(keep, `${n}.png`)).resize(W, H, { fit: 'cover' }).toBuffer(), left: (i % 5) * W, top: Math.floor(i / 5) * H }))); await sharp({ create: { width: W * 5, height: H * 4, channels: 3, background: '#d8c8ac' } }).composite(parts).webp({ quality: 88 }).toFile('app/assets/textures/dharohar_cards.webp'); console.log('app/assets/textures/dharohar_cards.webp', keep);
