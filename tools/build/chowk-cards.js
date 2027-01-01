#!/usr/bin/env node
/**
 * The faces on the cards of "Who am I?" (app/src/builders/chowk-khel.js): photographs of the lesson's own six helpers, each before a calm ground of its own.
 *
 *   npm start                                            (the app must be served)
 *   node tools/build/chowk-cards.js http://localhost:4000/app/     writes app/assets/textures/chowk_cards.webp (three across, two down)
 */
import path from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const W = 384, H = 336, base = process.argv[2] ?? 'http://localhost:4000/app/', browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await (await browser.newContext({ viewport: { width: W * 3, height: H * 2 }, deviceScaleFactor: 2 })).newPage(); page.on('pageerror', (e) => console.error(e.message));
  await page.route('**/_cards.html', (r) => r.fulfill({ contentType: 'text/html', body: `<html><body style="margin:0"><script src="lib/aframe.min.js"></script><script type="module">
import { Vyakti } from './src/builders/chowk-tan.js'; import { iris } from './src/builders/chowk-aankh.js'; import { strands } from './src/builders/chowk-baal.js';
const W = ${W}, H = ${H}, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(2); R.setSize(W * 3, H * 2); document.body.append(R.domElement); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setScissorTest(true);
const scene = new THREE.Scene(), map = await new THREE.TextureLoader().loadAsync('assets/hdri/chowk.jpg'); map.mapping = THREE.EquirectangularReflectionMapping; map.colorSpace = THREE.SRGBColorSpace; scene.environment = map; scene.environmentIntensity = 0.6;
const sun = new THREE.DirectionalLight('#ffe9cc', 2.5); sun.position.set(-3, 5, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -1 }); sun.shadow.normalBias = 0.016; scene.add(sun, new THREE.HemisphereLight('#cfdcff', '#b08a60', 1.0));
const cam = new THREE.PerspectiveCamera(26, W / H, 0.05, 60), shared = { iris: iris(), hairs: strands(), sun: sun.position.clone().normalize() }, who = [['daktar', '#6fb3ad'], ['guru', '#e0a95a'], ['police', '#7f9fc4'], ['kisan', '#8fb56b'], ['agni', '#8fb7c4'], ['dakiya', '#d99a72']];
for (const [i, [name, ground]] of who.entries()) { const v = new Vyakti(scene, name, shared); await v.ready; for (let q = 0; q < 300 && !(v.map.userData.ready && v.face.map.userData.ready && v.face.relief.userData.ready); q += 1) await new Promise((r) => setTimeout(r, 20)); v.stands(0, 0, 0, 0.1); v.pose({}); v.feel({ laugh: 0.35, smile: 0.6 }); scene.background = new THREE.Color(ground); const e = v.info.eye, y = (1 - Math.floor(i / 3)) * H; R.setViewport((i % 3) * W, y, W, H); R.setScissor((i % 3) * W, y, W, H); const near = i < 2, up = near ? -0.012 : 0.028; cam.position.set(0.12, e + up, near ? 0.92 : 1.0); cam.lookAt(0, e + up, 0); R.render(scene, cam); v.remove(); } window.done = true;
</script></body></html>` }));
  await page.goto(new URL('_cards.html', base).href); await page.waitForFunction(() => window.done, null, { timeout: 90000 }); await page.waitForTimeout(200); const shot = await page.screenshot({ type: 'png' }); await sharp(shot).resize(W * 3, H * 2, { kernel: 'lanczos3' }).webp({ quality: 90 }).toFile(path.join(TEXTURES_DIR, 'chowk_cards.webp')); console.log('chowk_cards.webp');
} finally { await browser.close(); }
