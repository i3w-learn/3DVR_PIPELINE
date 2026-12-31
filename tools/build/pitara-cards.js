#!/usr/bin/env node
/**
 * The ten pictures on the cards of the game in "My toys": each toy by itself on a calm pale ground. They are photographs of the lesson's own toys, as they stand
 * round the boy in its last step, in a sun that comes from before them.
 *
 *   node tools/build/pitara-cards.js [http://localhost:PORT/app/]     writes app/assets/textures/pitara_cards.webp      (needs the app server and Google Chrome)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.argv[2] ?? 'http://localhost:5653/app/', W = 400, H = 345, BIG = 3, ACROSS = 5;
/** Each toy in the order of TOYS in tools/build/mytoys.js: from where it is seen (aside, up, to the front), how much of the picture it fills, the ground behind it. */
const PICTURES = [
  { name: 'ball', from: [0.1, 0.25, 1], fill: 0.80, ground: '#e4eef3' }, { name: 'top', from: [0, 0.22, 1], fill: 0.86, ground: '#e4eef3' }, { name: 'train', from: [0.55, 0.42, 1], fill: 0.92, ground: '#e4eef3' }, { name: 'car', from: [0.25, 0.36, 1], fill: 0.90, ground: '#e4eef3' }, { name: 'blocks', from: [-0.35, 0.36, 1], fill: 0.86, ground: '#e4eef3' },
  { name: 'teddy', from: [0, 0.12, 1], fill: 0.88, ground: '#e4eef3' }, { name: 'doll', from: [0, 0.12, 1], fill: 0.90, ground: '#e4eef3' }, { name: 'drum', from: [0, 0.50, 1], fill: 0.86, ground: '#e4eef3' }, { name: 'balloon', from: [0, 0, 1], fill: 0.90, ground: '#e4eef3' }, { name: 'kite', from: [0, 0, 1], fill: 0.90, ground: '#e4eef3' },
];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), cells = [];
try {
  const p = await b.newPage({ viewport: { width: 1000, height: 700 } }); p.on('pageerror', (e) => console.log('page:', e.message)); await p.goto(`${BASE}?role=teacher&lesson=evs-nur-my-toys&review=1&lang=en`); await p.waitForFunction(() => document.querySelector('[pitara]')?.components?.pitara?.shine, null, { timeout: 60000 }); await p.waitForTimeout(2500); await p.click('[data-action="pause"]');
  const urls = await p.evaluate(async ([list, w, h]) => {
    const c = document.querySelector('[pitara]').components.pitara, S = await import('/app/src/builders/pitara-stuff.js'), scene = c.el.sceneEl.object3D, R = c.el.sceneEl.renderer, V = THREE.Vector3; c.tick = () => {}; await new Promise((r) => setTimeout(r, 200)); c.last = null; c.now = { i: 11, t: 1e3 }; c.acts.lang = 'en'; c.show(11, c.plan.steps[11].length - 0.6, 1);
    const of = { ball: [c.ball.group], top: [c.top.group], train: [c.train.group], car: [c.car.group], blocks: [c.blocks[0], c.blocks[1], c.blocks[3]], teddy: [c.teddy.group], doll: [c.doll.group, c.doll.cap], drum: [c.drum.group, ...c.drum.sticks], balloon: [c.balloon.group], kite: [c.kite.group] }, all = Object.values(of).flat(), lamps = [], out = [];
    scene.traverse((o) => { if (o.isMesh || o.isSprite || o.isPoints) { let q = o, mine = null; while (q && !mine) { if (all.includes(q)) mine = q; q = q.parent; } o.userData.shot = { mine, was: o.visible }; } if (o.isDirectionalLight && o.castShadow) lamps.push(o); });
    S.U.roomAt.value.set(-1e4, 0, 0, 1); for (const l of lamps) { const to = l.target.getWorldPosition(new V()); l.position.copy(l.parent.worldToLocal(to.add(new V(4, 6, 7)))); l.intensity *= 0.36; } scene.background = null; const back = R.getClearAlpha(), size = R.getSize(new V(0, 0) && new THREE.Vector2()), ratio = R.getPixelRatio(); R.setClearAlpha(0); R.setPixelRatio(1); R.setSize(w, h, false);
    // Three blocks: two, and one on top of them.
    for (const [i, [x, y, turn]] of [[-0.54, 0.5, 0.10], [0.54, 0.5, -0.14], [0.04, 1.5, 0.06]].entries()) { const m = c.blocks[[1, 0, 3][i]]; m.position.set(x * 0.132, y * 0.132, 0.3); m.rotation.set(0, turn, 0); }
    for (const q of list) {
      const own = of[q.name]; scene.traverse((o) => { const s = o.userData.shot; if (s) o.visible = s.was && own.includes(s.mine); }); scene.updateMatrixWorld(true); const box = new THREE.Box3(), one = new V(); for (const g of own) g.traverse((o) => { if (!o.isMesh || !o.visible) return; const a = o.geometry.getAttribute('position'), many = o.isInstancedMesh ? 0 : a.count; for (let i = 0; i < many; i += 1) box.expandByPoint(one.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); });
      const mid = box.getCenter(new V()), dir = new V(...q.from).normalize(), cam = new THREE.PerspectiveCamera(18, w / h, 0.05, 100), far = 9; cam.position.copy(mid).addScaledVector(dir, far); cam.lookAt(mid); cam.updateMatrixWorld(true); // As near as it fits.
      let most = 0; const ends = [Infinity, -Infinity, Infinity, -Infinity], see = () => { for (const g of own) g.traverse((o) => { if (!o.isMesh || !o.visible || o.isInstancedMesh) return; const a = o.geometry.getAttribute('position'); for (let i = 0; i < a.count; i += 1) { one.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).project(cam); ends[0] = Math.min(ends[0], one.x); ends[1] = Math.max(ends[1], one.x); ends[2] = Math.min(ends[2], one.y); ends[3] = Math.max(ends[3], one.y); } }); most = Math.max((ends[1] - ends[0]) / 2, (ends[3] - ends[2]) / 2); }; see();
      cam.setViewOffset(w, h, ((ends[0] + ends[1]) / 4) * w, (-(ends[2] + ends[3]) / 4) * h, w, h); cam.zoom = q.fill / most; { const k = cam.zoom; cam.setViewOffset(w, h, ((ends[0] + ends[1]) / 4) * w * k, (-(ends[2] + ends[3]) / 4) * h * k, w, h); } cam.updateProjectionMatrix(); R.shadowMap.needsUpdate = true; R.render(scene, cam); R.render(scene, cam); out.push(R.domElement.toDataURL('image/png'));
    }
    void back; void size; void ratio; return out;
  }, [PICTURES, W * BIG, H * BIG]);
  for (const [i, url] of urls.entries()) cells.push(await sharp({ create: { width: W * BIG, height: H * BIG, channels: 3, background: PICTURES[i].ground } }).composite([{ input: Buffer.from(url.split(',')[1], 'base64') }]).png().toBuffer().then((q) => sharp(q).resize(W, H).toBuffer()));
} finally { await b.close(); }
const file = path.join(ROOT, 'app/assets/textures/pitara_cards.webp'), rows = Math.ceil(cells.length / ACROSS); await sharp({ create: { width: W * ACROSS, height: H * rows, channels: 3, background: '#fff' } }).composite(cells.map((input, i) => ({ input, left: (i % ACROSS) * W, top: Math.floor(i / ACROSS) * H }))).webp({ quality: 88, effort: 5 }).toFile(file); console.log(`pitara_cards.webp ${W * ACROSS}x${H * rows} ${Math.round((await fs.stat(file)).size / 1024)} KB`);
