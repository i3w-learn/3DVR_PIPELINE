#!/usr/bin/env node
/**
 * The seven pictures on the cards of the game in "Things in our kitchen": photographs of the things of the lesson themselves, each alone before a quiet coloured
 * ground, in the light of the kitchen.
 *
 *   node tools/build/rasoighar-cards.js [http://localhost:PORT/app/]     writes app/assets/textures/rasoighar_cards.webp      (needs the app server and Google Chrome)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.argv[2] ?? 'http://localhost:5673/app/', W = 420, H = 317, BIG = 3;
/** Each: the step and second it is taken in, where it is looked at from and to (metres in the kitchen), how high the picture is there, its ground, and what else stays. The order is that of CARDS in kitchenthings.js. */
const PICTURES = [
  { name: 'stove', step: 2, t: 6, to: [0.265, 0.835, -0.255], from: [0.02, 1.36, 0.95], high: 0.56, ground: '#f3dfb6', keep: ['stove', 'lau'] },
  { name: 'cooker', step: 1, t: 7, to: [0.80, 0.905, -0.20], from: [0.55, 1.22, 1.1], high: 0.40, ground: '#f0c9a0', keep: ['cooker'] },
  { name: 'tawa', step: 5, t: 6.8, to: [0.375, 0.945, -0.255], from: [0.20, 1.42, 0.90], high: 0.38, ground: '#f3dfb6', keep: ['tawa', 'dough'] },
  { name: 'thali', step: 7, t: 1, to: [-0.275, 0.815, -0.345], from: [-0.275, 1.62, 0.42], high: 0.38, ground: '#cfe3d6', keep: ['thali', 'food'] },
  { name: 'matka', step: 7, t: 2, to: [-1.0, 1.005, -0.40], from: [-0.90, 1.12, 1.2], high: 0.57, ground: '#cfe3d6', keep: ['matka', 'beads'] },
  { name: 'glass', step: 8, t: 1.42, to: [-0.43, 0.872, -0.13], from: [-0.40, 0.95, 1.1], high: 0.205, ground: '#8fc3cf', keep: ['gilas'] },
  { name: 'fridge', step: 9, t: 2.6, to: [1.52, 0.80, -1.10], from: [1.20, 0.95, 1.4], high: 1.96, ground: '#9cc3dd', keep: ['fridge'] },
];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), cells = [];
try {
  const p = await b.newPage({ viewport: { width: W * BIG, height: H * BIG } }); p.on('pageerror', (e) => console.log('page:', e.message)); await p.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; }); await p.goto(`${BASE}?role=teacher&lesson=gk-lkg-kitchen-things&review=1&lang=en`); await p.waitForFunction(() => document.querySelector('[rasoighar]')?.components?.rasoighar?.still > 3, null, { timeout: 60000 }); await p.click('[data-action="pause"]'); await p.waitForTimeout(600);
  for (const q of PICTURES) {
    await p.evaluate(async (q) => {
      const R = document.querySelector('[rasoighar]').components.rasoighar, scene = document.querySelector('a-scene'), stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), V = THREE.Vector3, frame = () => new Promise((r) => requestAnimationFrame(r)); if (!window.__clean) { window.__clean = true; for (const e of document.querySelectorAll('body > *:not(a-scene)')) if (!e.querySelector('a-scene')) e.style.visibility = 'hidden'; const css = document.createElement('style'); css.textContent = 'button, svg, #teacher, .a-enter-vr { visibility: hidden !important; }'; document.head.append(css); }
      while (Number(document.querySelector('#position').textContent.split('/')[0]) < q.step) { document.querySelector('[data-action="next"]').click(); await new Promise((r) => setTimeout(r, 200)); }
      window.__back?.(); pause(true); stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: q.step - 1 } })); pause(false); window.__ahead += q.t * 1000; pause(true); R.last = null; R.look = [0, 1.26, 0.22, 1]; for (let i = 0; i < 4; i += 1) await frame();
      /* only the thing itself, on a plain ground of its colour that stands far behind it */ const keep = new Set(q.keep.flatMap((n) => [R[n]].flat()).map((o) => (o.isObject3D ? o : o.group ?? o.mesh ?? o.space))), above = new Set(); for (const o of keep) for (let a = o; a; a = a.parent) above.add(a); const hidden = [], hide = (o) => { if (o.visible && !o.isLight) { o.visible = false; hidden.push(o); } }; for (const o of [...R.set.children, ...R.root.children]) if (!above.has(o) && !(o.isMesh && o.material.colorWrite === false)) hide(o); const was = scene.object3D.background, sky = scene.object3D.children.filter((o) => { let own = false; o.traverse((c) => { if (c === R.root || c.isLight || c.isCamera) own = true; }); return !own; }); sky.forEach(hide); scene.object3D.background = new THREE.Color(q.ground);
      const tick = R.tick; R.tick = () => {}; const cam = scene.camera, to = new V(...q.to), from = new V(...q.from), far = from.distanceTo(to); R.set.localToWorld(to); R.set.localToWorld(from); cam.parent.updateMatrixWorld(true); const helper = new THREE.PerspectiveCamera(); helper.position.copy(from); helper.lookAt(to); document.querySelector('[look-controls]')?.components?.['look-controls']?.pause?.(); cam.position.copy(cam.parent.worldToLocal(from.clone())); cam.quaternion.copy(cam.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(helper.quaternion)); cam.fov = (2 * Math.atan(q.high / 2 / far) * 180) / Math.PI; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); window.__back = () => { R.tick = tick; for (const o of hidden) o.visible = true; scene.object3D.background = was; }; for (let i = 0; i < 3; i += 1) await frame();
    }, q); cells.push(await sharp(await p.screenshot()).resize(W, H).toBuffer());
  }
} finally { await b.close(); }
const file = path.join(ROOT, 'app/assets/textures/rasoighar_cards.webp'); await sharp({ create: { width: W * PICTURES.length, height: H, channels: 3, background: '#fff' } }).composite(cells.map((input, i) => ({ input, left: i * W, top: 0 }))).webp({ quality: 88, effort: 5 }).toFile(file); console.log(`rasoighar_cards.webp ${W * PICTURES.length}x${H} ${Math.round((await fs.stat(file)).size / 1024)} KB`);
