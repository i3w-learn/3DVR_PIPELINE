#!/usr/bin/env node
/**
 * The portraits on the answer cards of "First, second, third: the race": the lesson's own five animals, taken from its own stage.
 *
 *   PORT=5807 node tools/serve.js &   node tools/build/hod-cards.js [http://localhost:5807/app/]     writes app/assets/textures/hod_cards.webp (five in a row, 384 x 236 each)
 */
import path from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { ROOT } from '../lib/paths.js';

const base = process.argv[2] ?? 'http://localhost:5807/app/', W = 384, H = 236, K = 3;
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await (await b.newContext({ viewport: { width: W * K, height: H * K } })).newPage(); await page.goto(`${base}?role=teacher&lesson=math-lkg-ordinal-numbers&review=1&lang=en`); await page.waitForFunction(() => document.querySelector('[hod]')?.components?.hod?.state, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForTimeout(2500);
  const shots = []; for (const who of ['ghoda', 'oont', 'gadha', 'bakri', 'battakh']) shots.push(await page.evaluate(([n, W, H]) => {
    const T = AFRAME.THREE, el = document.querySelector('[hod]'), c = el.components.hod, sc = el.sceneEl, R = sc.renderer, r = c.racers[n], was = [], hide = (o) => { was.push([o, o.visible]); o.visible = false; }, chain = new Set(); for (let o = r.space; o; o = o.parent) chain.add(o); const walk = (o) => { for (const q of o.children) { if (q === r.space || q.isLight || q.isCamera) continue; if (chain.has(q)) walk(q); else if (!q.isLight) { let lit = false; q.traverse((z) => { lit ||= z.isLight; }); if (!lit) hide(q); } } }; walk(sc.object3D);
    r.space.position.set(0, 0, -5); r.space.visible = true; r.space.updateMatrixWorld(true); const pose = { ...r.STAND, yaw: 0.62, smile: 1, spot: null, neck: [-0.18, 0], head: [-0.22, 0.02, 0.04] }; r.show(pose, { clock: 0.4, far: 0 }); r.glow(0.12); r.space.updateMatrixWorld(true); const head = r.body.joint.head.getWorldPosition(new T.Vector3()), tall = { ghoda: 1.10, oont: 1.25, gadha: 1.06, bakri: 0.78, battakh: 0.66 }[n], down = { ghoda: 0.24, oont: 0.24, gadha: 0.10, bakri: 0.12, battakh: 0.17 }[n], left = { ghoda: 0.10, oont: 0.10, gadha: 0.08, bakri: 0.06, battakh: 0.10 }[n];
    const cam = new T.PerspectiveCamera(16, W / H, 0.1, 100), far = tall / 2 / Math.tan(8 * Math.PI / 180); cam.position.set(head.x - left, head.y - down + 0.15, head.z + far); cam.lookAt(head.x - left, head.y - down, head.z); cam.updateMatrixWorld(true); const back = sc.object3D.background, fog = sc.object3D.fog; sc.object3D.fog = null; sc.object3D.background = new T.Color({ ghoda: '#a9c9bd', oont: '#8fb3cf', gadha: '#d9b98a', bakri: '#9fbf8c', battakh: '#7fa3c4' }[n]); R.setRenderTarget(null); R.shadowMap.needsUpdate = true; R.render(sc.object3D, cam); const url = R.domElement.toDataURL('image/png'); sc.object3D.background = back; sc.object3D.fog = fog; for (const [o, q] of was) o.visible = q; return url;
  }, [who, W, H]));
  const parts = await Promise.all(shots.map((u) => sharp(Buffer.from(u.split(',')[1], 'base64')).resize(W, H, { fit: 'cover' }).toBuffer())), out = path.join(ROOT, 'app/assets/textures/hod_cards.webp'); await sharp({ create: { width: W * 5, height: H, channels: 3, background: '#fff' } }).composite(parts.map((input, i) => ({ input, left: i * W, top: 0 }))).webp({ quality: 88 }).toFile(out); console.log(path.relative(ROOT, out));
} finally { await b.close(); }
