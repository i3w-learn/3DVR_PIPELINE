#!/usr/bin/env node
/**
 * The eleven round pictures on the cards of the game in "Air around us" (app/src/builders/purvai-khel.js): photographs of real things, taken in the lesson
 * itself. Its own kite, cottage, washing, boat, balloon and hill, and, laid on its meadow, a scanned stone, chair and book of the project's library, a clay
 * water pot and a brick. The app must be running:
 *   PORT=5841 node tools/serve.js &   node tools/build/purvai-cards.js http://localhost:5841     writes app/assets/textures/purvai_cards.webp (4 x 4 cells)
 * The order is that of PIC in tools/build/airaround.js.
 */
import { createRequire } from 'node:module';
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), CELL = 320, NAMES = ['kite', 'stone', 'house', 'clothes', 'chair', 'pot', 'boat', 'hill', 'brick', 'balloon', 'book'], home = process.argv[2] ?? 'http://localhost:5841';
/** For each: the step and second, where the camera stands, what it looks at, its angle; `lay`: a model put on the grass, how tall. */
const SHOTS = {
  kite: { at: [3, 3.4], look: 'kite', from: [-0.35, -0.75, 2.5], fov: 41 }, stone: { at: [4, 0.2], lay: 'realboulder', tall: 0.42, from: [-0.3, 0.65, 1.5], fov: 28 }, house: { at: [4, 0.2], look: 'house', from: [6.2, 0.5, 8.0], fov: 38 }, clothes: { at: [5, 5], look: [0.82, 1.42, -2.45], from: [0.0, -0.05, 2.2], fov: 48 },
  chair: { at: [4, 0.2], lay: 'realplasticchair', tall: 0.8, from: [-0.8, 1.35, 1.7], fov: 27 }, pot: { at: [4, 0.2], lay: 'matka', tall: 0.5, from: [-0.3, 0.75, 1.6], fov: 26 }, boat: { at: [8, 5.5], look: 'boat', from: [-1.6, 0.9, 6.4], fov: 47 }, hill: { at: [4, 0.2], look: [175, 40, -520], from: 'eye', fov: 24 },
  brick: { at: [4, 0.2], lay: 'brick', tall: 0.24, from: [-0.45, 0.75, 0.95], fov: 26 }, balloon: { at: [9, 6.6], look: 'balloon', from: [0.1, 0.0, 2.1], fov: 34 }, book: { at: [4, 0.2], lay: 'realbook', tall: 0.42, from: [-0.1, 0.55, 1.3], fov: 32, stand: true },
};
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 640, height: 640 } }); page.on('pageerror', (e) => console.log('page:', e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${home}/app/?role=teacher&lesson=evs-ukg-air-around-us&review=1&lang=hi`); await page.waitForFunction(() => document.querySelector('#position')?.textContent); await page.click('[data-action="pause"]'); await page.waitForTimeout(3000);
const cells = []; let step = 1;
for (const [i, name] of [...NAMES.entries()].sort((a, b) => SHOTS[a[1]].at[0] - SHOTS[b[1]].at[0])) {
  const shot = SHOTS[name], [n, t] = shot.at; while (step < n) { await page.click('[data-action="next"]'); step += 1; await page.waitForTimeout(150); }
  await page.evaluate((s) => { const g = document.querySelector('#stage'), z = (paused) => g.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; g.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); z(false); window.__ahead += s * 1000; z(true); }, t); await page.waitForTimeout(700);
  const url = await page.evaluate(async ({ shot, name }) => {
    const c = document.querySelector('[purvai]').components.purvai, scene = c.el.sceneEl, R = scene.renderer, V = (...a) => new THREE.Vector3(...a), root = c.el.object3D; let own = null, at = null;
    if (shot.lay === 'brick') own = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.22, 70, 30, 34), new THREE.MeshStandardMaterial({ color: '#b4573a', roughness: 0.95 }));
    if (shot.lay === 'brick') { const g = own.geometry, p = g.getAttribute('position'), col = []; for (let k = 0; k < p.count; k += 1) { const h = Math.sin(Math.round(p.getX(k) * 150) * 12.9898 + Math.round(p.getY(k) * 150) * 78.233 + Math.round(p.getZ(k) * 150) * 37.719) * 43758.5453, n = (h - Math.floor(h)) ** 3 - 0.3; p.setXYZ(k, p.getX(k) * (1 + 0.006 * n), p.getY(k) * (1 + 0.012 * n), p.getZ(k) * (1 + 0.012 * n)); const v = 0.80 + 0.34 * n; col.push(v, v * (0.96 + 0.06 * n), v); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); own.material.vertexColors = true; g.computeVertexNormals(); }
    else if (shot.lay === 'matka') { /* a round water pot, thrown on the wheel: belly, neck, lip */ const pts = [[0.02, 0], [0.16, 0.01], [0.30, 0.08], [0.39, 0.20], [0.42, 0.32], [0.39, 0.45], [0.29, 0.56], [0.18, 0.62], [0.155, 0.67], [0.17, 0.72], [0.215, 0.76], [0.225, 0.785], [0.20, 0.79], [0.15, 0.74], [0.13, 0.66]], g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((q) => new THREE.Vector2(...q))).getPoints(90), 96), p = g.getAttribute('position'), col = []; for (let k = 0; k < p.count; k += 1) { const y = p.getY(k), h = Math.sin(k * 12.9898) * 43758.5453, n = h - Math.floor(h), ring = Math.sin(y * 210) * 0.03, a = Math.atan2(p.getZ(k), p.getX(k)), soot = 0.10 * Math.sin(a * 2 + 1 + y * 3), v = 0.90 + ring + 0.12 * (n - 0.5) + soot - 0.25 * Math.max(0, 0.15 - y) * 5, band = Math.abs(y - 0.49) < 0.012 || Math.abs(y - 0.53) < 0.006 ? 1.6 : 1; col.push(v * band, v * band * 1.02, v * band); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); own = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#a9502f', roughness: 0.88, vertexColors: true, side: THREE.DoubleSide })); }
    else if (shot.lay) { const loader = new THREE.GLTFLoader(), draco = scene.systems['gltf-model'].getDRACOLoader(); loader.setDRACOLoader(draco); own = (await loader.loadAsync(`/app/assets/models/${shot.lay}.glb`)).scene; }
    if (own) { const g = new THREE.Group(); g.add(own); if (shot.stand) own.rotation.set(1.15, 0.0, 0); const b = new THREE.Box3().setFromObject(g), s = b.getSize(V()), k = shot.tall / Math.max(s.y, 0.6 * s.x); own.position.sub(b.getCenter(V())); own.position.y += s.y / 2; g.scale.setScalar(k); g.rotation.y = 0.5; const y = root.position.y; g.position.set(0.5, y - 0.02 + (await import('/app/src/builders/purvai-naksha.js')).high(0.5, -2.6), -2.6); root.parent.add(g); own.traverse((m) => { m.castShadow = m.receiveShadow = true; }); own = g; at = V(0.5, g.position.y + 0.5 * k * s.y, -2.6); }
    else { const p = shot.look === 'kite' ? c.see.kite.at : shot.look === 'balloon' ? c.see.balloon : shot.look === 'boat' ? [0, 0, 0] : shot.look === 'house' ? [c.place.house.position.x, 1.75, c.place.house.position.z] : shot.look; at = V(...p).add(root.position); if (shot.look === 'boat') at.set(c.boat.group.position.x + 0.1, 1.05, c.boat.group.position.z).add(root.position); }
    const other = name === 'kite' ? [c.firki.group] : [c.firki.group, c.kite.group, c.kite.tail, c.kite.line], people = [c.boy.holder, c.girl.holder, c.kidOn, ...other], was = people.map((p) => p.visible); people.forEach((p) => { p.visible = false; }); c.words && root.traverse((o) => { if (o.material?.depthTest === false && o.visible) { o.userData.hid = true; o.visible = false; } }); if (own && c.basket) c.basket.visible = false;
    const cam = new THREE.PerspectiveCamera(shot.fov, 1, 0.05, 4000); if (shot.from === 'eye') cam.position.set(0, 1.0, 0); else cam.position.copy(at).add(V(...shot.from)); cam.lookAt(at); cam.updateMatrixWorld(true); scene.object3D.updateMatrixWorld(true); R.setSize(640, 640, false); R.shadowMap.needsUpdate = true; for (let k = 0; k < 2; k += 1) R.render(scene.object3D, cam); const out = R.domElement.toDataURL('image/png');
    people.forEach((p, k) => { p.visible = was[k]; }); root.traverse((o) => { if (o.userData.hid) { o.visible = true; delete o.userData.hid; } }); own?.removeFromParent(); return out;
  }, { shot, name });
  cells.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { fit: 'cover' }).modulate({ brightness: 1.06, saturation: 1.05 }).sharpen(0.6).png().toBuffer(), left: (i % 4) * CELL, top: Math.floor(i / 4) * CELL });
}
await browser.close(); const file = path.join(TEXTURES_DIR, 'purvai_cards.webp'); await sharp({ create: { width: 4 * CELL, height: 4 * CELL, channels: 3, background: '#8fb2dc' } }).composite(cells).webp({ quality: 88 }).toFile(file); console.log(path.basename(file), cells.length);
