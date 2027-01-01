#!/usr/bin/env node
/**
 * The twelve round pictures on the cards of the game in "Rhyming words" (app/src/builders/tukbandi-khel.js): photographs of the lesson's own cat, mat, frog,
 * log, goat, boat, bee, tree, mouse, house, duck and truck, each alone on its river bank. The app must be running:
 *   PORT=5885 node tools/serve.js &   node tools/build/tukbandi-cards.js http://localhost:5885     writes app/assets/textures/tukbandi_cards.webp (4 x 4 cells)
 * The order is that of PIC in tools/build/rhymingwords.js.
 */
import { createRequire } from 'node:module';
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), CELL = 320, NAMES = ['cat', 'mat', 'frog', 'log', 'goat', 'boat', 'bee', 'tree', 'mouse', 'house', 'duck', 'truck'], home = process.argv[2] ?? 'http://localhost:5885';
/** What is looked at (in the set's metres), from where, and the angle. */
const SHOTS = {
  cat: [[0.0, 0.33, -1.6], [0.25, 0.10, 1.9], 24], mat: [[0.12, -0.02, -1.6], [0.1, 0.95, 1.55], 38], frog: [[0.0, 0.16, -1.6], [0.1, 0.10, 1.6], 26], log: [[0.24, -0.06, -2.74], [1.45, 0.80, 1.90], 42], goat: [[0.05, 0.46, -1.6], [0.3, 0.10, 2.3], 31], boat: [[-0.1, 0.10, -2.85], [0.5, 0.55, 2.6], 40],
  bee: [[0.0, 0.54, -1.6], [0.1, 0.06, 1.5], 24], tree: [[1.0, 0.95, -1.86], [-0.2, 0.15, 4.0], 32], mouse: [[0.0, 0.23, -1.6], [0.1, 0.08, 1.5], 24], house: [[0.5, 0.50, -1.78], [-0.4, 0.15, 2.6], 30], duck: [[0.0, 0.25, -1.6], [0.15, 0.08, 1.7], 21], truck: [[0.0, 0.38, -1.6], [0.1, 0.25, 2.4], 29],
};
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 640, height: 640 } }); page.on('pageerror', (e) => console.log('page:', e.message));
await page.goto(`${home}/app/?role=teacher&lesson=eng-ukg-rhyming-words&review=1&lang=en`); await page.waitForFunction(() => document.querySelector('[tukbandi]')?.components?.tukbandi?.whole?.(), null, { timeout: 60000 }); await page.waitForTimeout(2500); await page.click('[data-action="pause"]'); await page.waitForTimeout(600);
const cells = [];
for (const [i, name] of NAMES.entries()) {
  const url = await page.evaluate(async ([name, [look, from, fov]]) => {
    const c = document.querySelector('[tukbandi]').components.tukbandi, scene = c.el.sceneEl, R = scene.renderer, V = (...a) => new THREE.Vector3(...a), GO = await import('/app/src/builders/tukbandi-billi-chaal.js'), N = await import('/app/src/builders/tukbandi-natak.js'), { Trail } = await import('/app/src/builders/tukbandi-chuha.js'), { as, standing } = await import('/app/src/builders/tukbandi-chaal.js'), { FROGS } = await import('/app/src/builders/tukbandi-mendhak.js'), k = 20.3, at = [0, 0, -1.6]; c.tick = () => {}; c.play?.(); c.nobody(k); c.boy.holder.visible = c.girl.holder.visible = c.stage.group.visible = c.words.group.visible = c.game.root.visible = false; c.set.position.set(0, 0.42, 0); for (const q of ['bee', 'truck', 'boat', 'log', 'hole', 'tana', 'house', 'mouse']) c[q].small?.(false); c.place.grass.short.value = 1; c.tree.casts(true);
    const H = c.cat.home, D = c.ducks[0].home, eye = [look[0] + from[0], look[1] + from[1], look[2] + from[2]];
    if (name === 'cat') c.animal(c.cat, { ...GO.sit(GO.standing(H), H, 1, 0.118, 0.72), x: 0, y: 0, z: -1.6, yaw: 0.35, smile: 0.9 }, 1.5, k, 0, eye);
    if (name === 'mat') { c.mat.show(true, { at: [0.12, 0.012, -1.6], yaw: 0.52 }); c.mat.mesh.scale.setScalar(1); c.place.grass.bare.value.set(0.12, -1.6, 0.76, 0.52); }
    if (name === 'frog') { c.frogs.show(0, k, { at: [0, 0.0, -1.6, 0.25], look: [0, 0], glad: 0.6, puff: 0 }); const q = c.frogs.all[0]; q.space.scale.setScalar(0.232 * FROGS[0].size * 1.3); q.space.updateMatrix(); }
    if (name === 'log') c.log.show(true, { at: N.LOG, turn: 0.4, yaw: 0.25 }, k);
    if (name === 'boat') c.goat.space.visible = false; if (name === 'boat' || name === 'goat') { const b = c.boat; b.show(true, { at: name === 'boat' ? N.BOAT : [0, -90], yaw: 0.85 }, k); if (name === 'goat') { c.set.add(c.goat.space); c.animal(c.goat, { ...as(standing(c.goat.home), { smile: 0.6 }), x: 0, y: 0, z: -1.6, yaw: 0.5 }, 1.0, k, 0, eye); } }
    if (name === 'bee') c.bee.pose({ at: [0, 0.52, -1.6], turn: 0.5, size: 0.24, flap: 1, feet: [], face: { smile: 1, laugh: 0.3 } }, k);
    if (name === 'tree') { const [x, z] = N.TREE; c.tree.detail('near'); c.tree.group.visible = true; c.tree.group.position.set(x, 0.97, z); c.tree.group.scale.setScalar(0.185); c.tana.show(true, [x, 0, z]); c.hole.show(true, { at: [x, N.HOLE, z + c.tana.front], lamp: 1 }); }
    if (name === 'mouse') { const M = c.mouse; M.group.visible = true; M.grow(1.75); M.lays(4); M.rest(); M.stand(new Trail([{ p: at, yaw: 0.3, sit: 1 }]), k); M.look(eye[0], eye[1], eye[2], 0.9); M.want.joy = 0.9; M.settle(); }
    if (name === 'house') c.house.show(true, { at: [0.5, 0, -1.78], yaw: -0.05, door: 0, lamp: 0, room: 0 });
    if (name === 'duck') c.animal(c.ducks[0], { ...GO.standing(D), smile: 0, x: 0, y: 0, z: -1.6, yaw: 0.65 }, 1.1, k, 0, eye);
    if (name === 'truck') c.truck.show(true, { at, yaw: 0.6 }, k);
    const cam = new THREE.PerspectiveCamera(fov, 1, 0.05, 4000), root = c.root.getWorldPosition(V()); cam.position.set(...eye).add(c.set.position).add(root); cam.lookAt(V(...look).add(c.set.position).add(root)); cam.updateMatrixWorld(true); scene.object3D.updateMatrixWorld(true); R.setSize(640, 640, false); R.shadowMap.needsUpdate = true; for (let q = 0; q < 2; q += 1) { R.shadowMap.needsUpdate = true; R.render(scene.object3D, cam); } const out = R.domElement.toDataURL('image/png'); if (name === 'goat') { c.boat.group.add(c.goat.space); } return out;
  }, [name, SHOTS[name]]);
  cells.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { fit: 'cover' }).modulate({ brightness: 1.04, saturation: 1.05 }).sharpen(0.6).png().toBuffer(), left: (i % 4) * CELL, top: Math.floor(i / 4) * CELL });
}
await browser.close(); const file = path.join(TEXTURES_DIR, 'tukbandi_cards.webp'); await sharp({ create: { width: 4 * CELL, height: 4 * CELL, channels: 3, background: '#8fb2dc' } }).composite(cells).webp({ quality: 88 }).toFile(file); console.log(path.basename(file), cells.length);
