#!/usr/bin/env node
/**
 * The three pictures on the cards of "What does each child need?" in "Count and match": the chair, the bone and the nest of the lesson itself, each alone before a
 * quiet coloured ground.
 *
 *   node tools/build/jodi-cards.js [http://localhost:PORT/app/]     writes app/assets/textures/jodi_things.webp      (needs the app server and Google Chrome)
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.argv[2] ?? 'http://localhost:5673/app/', W = 472, H = 336;
/** Each: which list of the component, from where it is seen, its middle, how high the picture is there (metres), its ground. The order is that of `PICTURES` in jodi-khel.js. */
const PICTURES = [{ name: 'chairs', from: [0.55, 0.50, 1.0], to: [0, 0.255, -0.01], high: 0.76, ground: '#cfe3d6' }, { name: 'bones', from: [0.06, 0.62, 0.30], to: [0, 0.015, 0], high: 0.150, ground: '#8fb7a6', turn: 0.3 }, { name: 'nests', from: [0, 0.34, 0.6], to: [0, 0.028, 0], high: 0.225, ground: '#f3dcb0' }];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const p = await b.newPage({ viewport: { width: 640, height: 480 } }); p.on('pageerror', (e) => console.log('page:', e.message)); await p.goto(`${BASE}?role=teacher&lesson=math-nur-count-match&review=1&lang=en`); await p.waitForFunction(() => document.querySelector('[jodi]')?.components?.jodi?.now && document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const cells = []; for (const q of PICTURES) { const url = await p.evaluate(({ q, W, H }) => { const J = document.querySelector('[jodi]').components.jodi, R = J.el.sceneEl.renderer, V = THREE.Vector3, scene = new THREE.Scene(), src = J[q.name][0], m = new THREE.Mesh(src.geometry, src.material), S = 3, to = new V(...q.to), from = new V(...q.from), cam = new THREE.PerspectiveCamera((2 * Math.atan(q.high / 2 / from.distanceTo(to)) * 180) / Math.PI, W / H, 0.05, 20); m.rotation.y = q.turn ?? 0; m.castShadow = m.receiveShadow = true; scene.add(m); scene.background = new THREE.Color(q.ground); scene.environment = J.el.sceneEl.object3D.environment;
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.22 })); floor.receiveShadow = true; scene.add(floor); const sun = new THREE.DirectionalLight('#ffe2b4', 2.8); sun.position.set(-1.2, 2.2, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -0.6, right: 0.6, top: 0.6, bottom: -0.6, near: 0.2, far: 5 }); sun.shadow.radius = 6; scene.add(sun, new THREE.HemisphereLight('#fff4e0', '#b7ad86', 0.9)); cam.position.copy(from); cam.lookAt(to);
      const T = new THREE.WebGLRenderTarget(W * S, H * S, { samples: 4, colorSpace: THREE.SRGBColorSpace }), was = R.getRenderTarget(), auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = true; R.shadowMap.needsUpdate = true; R.setRenderTarget(T); R.clear(); R.render(scene, cam); const d = new Uint8Array(W * S * H * S * 4); R.readRenderTargetPixels(T, 0, 0, W * S, H * S, d); R.setRenderTarget(was); R.shadowMap.autoUpdate = auto; T.dispose(); const c = document.createElement('canvas'); c.width = W * S; c.height = H * S; const x = c.getContext('2d'), I = x.createImageData(W * S, H * S), lin = (v) => { return v; }; for (let j = 0; j < H * S; j += 1) for (let i = 0; i < W * S; i += 1) { const a = ((H * S - 1 - j) * W * S + i) * 4, o = (j * W * S + i) * 4; for (let k = 0; k < 3; k += 1) I.data[o + k] = lin(d[a + k]); I.data[o + 3] = 255; } x.putImageData(I, 0, 0); return c.toDataURL('image/png'); }, { q, W, H }); cells.push(await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(W, H).toBuffer()); }
  const out = await sharp({ create: { width: W * PICTURES.length, height: H, channels: 3, background: '#fff' } }).composite(cells.map((input, i) => ({ input, left: i * W, top: 0 }))).webp({ quality: 90, effort: 5 }).toFile(path.join(TEXTURES_DIR, 'jodi_things.webp')); console.log(`jodi_things.webp ${out.width}x${out.height} ${Math.round(out.size / 1024)} KB`);
} finally { await b.close(); }
