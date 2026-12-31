#!/usr/bin/env node
/**
 * The five pictures on the cards of the game in "Our five senses": her eyes, an ear, her nose, her tongue, her open hand. They are photographs of the girl of the
 * lesson herself, in her own light.
 *
 *   node tools/build/indriya-cards.js [http://localhost:PORT/app/]     writes app/assets/textures/indriya_cards.webp      (needs the app server and Google Chrome)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.argv[2] ?? 'http://localhost:5633/app/', W = 400, H = 345, BIG = 3;
/** Each: her face, the turn of her head, what of her is looked at (a place in her head's own measure, or her hand) and how many metres high the picture is. */
const PICTURES = [
  { name: 'eyes', face: { smile: 0.6, wide: 0.3, browUp: 0.2 }, turn: 0, at: [0, 0.03, 0.6], high: 0.62 },
  { name: 'ears', face: { smile: 0.6 }, turn: -1.12, tuck: 1, at: [0.93, -0.06, -0.1], high: 0.62 },
  { name: 'nose', face: { smile: 0.55 }, turn: -0.72, at: [0, -0.24, 0.8], high: 0.56 },
  { name: 'tongue', face: { tongue: 1 }, tongue: 1, turn: 0, at: [0, -0.64, 0.8], high: 0.5 },
  { name: 'skin', face: { smile: 0.7 }, turn: 0.1, hand: true, high: 0.68 },
];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), cells = [];
try {
  const p = await b.newPage({ viewport: { width: W * BIG, height: H * BIG } }); p.on('pageerror', (e) => console.log('page:', e.message)); await p.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; }); await p.goto(`${BASE}?role=teacher&lesson=evs-lkg-five-senses&review=1`); await p.waitForFunction(() => document.querySelector('[indriya]')?.components?.indriya?.now, null, { timeout: 60000 }); await p.click('[data-action="pause"]'); await p.waitForTimeout(900);
  for (const q of PICTURES) {
    await p.evaluate(async (q) => {
      const C = document.querySelector('[indriya]').components.indriya, scene = document.querySelector('a-scene'), stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), V = THREE.Vector3; for (const e of document.querySelectorAll('body > *:not(a-scene)')) if (!e.querySelector('a-scene')) e.style.visibility = 'hidden'; const hide = document.createElement('style'); hide.textContent = 'button, svg, #teacher, .a-enter-vr { visibility: hidden !important; }'; document.head.append(hide);
      pause(true); stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: 0 } })); pause(false); window.__ahead += 8200; pause(true); C.last = null; C.touch.was ??= C.touch.answer.bind(C.touch); C.touch.answer = (s) => { Object.assign(s.face, { laugh: 0, oh: 0, glad: 0, shut: 0, wide: 0, browUp: 0 }, q.face); s.turn = q.turn; s.tilt = 0; s.roll = 0; s.stay = 1; s.tuck = q.tuck ?? 0; s.near = 0; s.lights = { eyes: 0, ears: 0, nose: 0, mouth: 0, hand: 0 }; s.tongue = { out: q.tongue ?? 0, side: 0, lift: 0 }; s.gaze = [0.42 + 2.6 * Math.sin(q.turn), 2, -2.4 + 2.6 * Math.cos(q.turn)]; if (q.hand) s.left = { ...s.left, at: [1.5, -0.95, 0.7], along: [0.06, 1, 0.04], palm: [0, 0.02, 1], elbow: [1, -0.75, -0.1], lift: 0.05, hand: [[0.2, -0.1, -0.05, -0.06], [0.14, -0.05, 0.05, 0.02], [0.03, -0.04, 0.05, 0.02], [-0.08, -0.03, 0.06, 0.03], [-0.2, -0.02, 0.07, 0.03]] }; return s; };
      C.words.root; for (const w of C.words.all) { w.a.material.visible = false; w.b.material.visible = false; } C.shine.mesh.visible = false; for (const g of [C.place.nearStuff]) g.visible = true; for (let i = 0; i < 4; i += 1) await new Promise((r) => requestAnimationFrame(r));
      const to = q.hand ? C.body.inHand(0, 0.02, 0.36, 0).applyMatrix4(C.girl.matrixWorld) : new V(...q.at).applyMatrix4(C.headAt).applyMatrix4(C.girl.matrixWorld), cam = scene.camera, eye = cam.getWorldPosition(new V()), far = 3.2; cam.parent.updateMatrixWorld(true); window.__cam ??= { fov: cam.fov, parent: cam.parent };
      const from = new V(to.x, to.y + 0.02, to.z + far), inside = cam.parent.worldToLocal(from.clone()); cam.position.copy(inside); cam.fov = (2 * Math.atan(q.high / 2 / far) * 180) / Math.PI; cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); void eye; const look = document.querySelector('[look-controls]'); look?.components?.['look-controls']?.pause?.(); for (let i = 0; i < 3; i += 1) await new Promise((r) => requestAnimationFrame(r));
    }, q); cells.push(await sharp(await p.screenshot()).resize(W, H).toBuffer());
  }
} finally { await b.close(); }
const file = path.join(ROOT, 'app/assets/textures/indriya_cards.webp'); await sharp({ create: { width: W * PICTURES.length, height: H, channels: 3, background: '#fff' } }).composite(cells.map((input, i) => ({ input, left: i * W, top: 0 }))).webp({ quality: 88, effort: 5 }).toFile(file); console.log(`indriya_cards.webp ${W * PICTURES.length}x${H} ${Math.round((await fs.stat(file)).size / 1024)} KB`);
