#!/usr/bin/env node
/**
 * The twelve pictures on the cards of the game in "How a butterfly grows": egg, leaf, pupa, butterfly and caterpillar are photographs of the lesson's own, the others of
 * models that are in the app already (their makers and licences: docs/CREDITS.md). All before the same plain soft ground, in the same light.
 *
 *   node tools/build/madar-cards.js [http://localhost:PORT/app/]     writes app/assets/textures/madar_cards.webp      (needs the app server and Google Chrome)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.argv[2] ?? 'http://localhost:5633/app/', W = 320, H = 276, BIG = 3;
/** Each: what, how it is turned [x, y, z], how much of the picture it fills, and which part of it from the top is shown. */
const PICTURES = [['egg', [0.1, 0.3, 0], 0.82], ['model:realhibiscus', [0.1, 0, 0], 0.92, 0.42], ['model:realboulder', [0.15, 0.5, 0], 0.80], ['leaf', [0, 0, 0.5], 0.86], ['model:bread', [0.3, 0.6, 0], 0.82], ['model:realclownfish', [0, 1.2, 0], 0.86], ['pupa', [0, 0.25, 0], 0.88], ['model:realmango', [0.1, 0.4, 0], 0.80], ['fly', [0, 0, 0], 0.88], ['model:realtailorbird', [0, 0.9, 0], 0.86], ['model:realfrog', [0.1, 0.6, 0], 0.84], ['cat', [0, 0, 0], 0.88]];
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), cells = [];
try {
  const p = await b.newPage({ viewport: { width: W * BIG, height: H * BIG } }); p.on('pageerror', (e) => console.log('page:', e.message)); await p.goto(`${BASE}?role=teacher&lesson=evs-ukg-butterfly-life-cycle&review=1`); await p.waitForFunction(() => document.querySelector('[madar]')?.components?.madar?.now, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  for (const [what, turn, fill, top = 1] of PICTURES) {
    const url = await p.evaluate(async ([what, turn, fill, ratio, top]) => {
      const C = document.querySelector('[madar]').components.madar, scene = document.querySelector('a-scene'), S = (window.__studio ??= (() => { C.tick = () => {}; const g = new THREE.Group(); g.position.set(0, 40, 0); scene.object3D.add(g); const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#b4d0de', fog: false, toneMapped: false })); back.position.z = -8; g.add(back); const seat = new THREE.Group(); g.add(seat); return { g, seat }; })());
      while (S.seat.children.length) S.seat.remove(S.seat.children[0]); S.seat.rotation.set(0, 0, 0); S.seat.scale.setScalar(1); S.seat.position.set(0, 0, 0); let o;
      if (what.startsWith('model:')) { const file = `assets/models/${what.slice(6)}.glb`; const probe = document.createElement('a-entity'); probe.setAttribute('gltf-model', file); const box = document.createElement('a-entity'); box.appendChild(probe); scene.appendChild(box); await new Promise((r, no) => { probe.addEventListener('model-loaded', r, { once: true }); probe.addEventListener('model-error', () => no(new Error(file)), { once: true }); }); o = probe.getObject3D('mesh'); o.traverse((q) => { if (q.isMesh) { q.frustumCulled = false; q.castShadow = q.receiveShadow = false; } }); }
      else if (what === 'egg') { C.egg.show({}); o = C.egg.group; o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); }
      else if (what === 'pupa') { C.pupa.show({}); o = C.pupa.group; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); }
      else if (what === 'leaf') { o = new THREE.Mesh(C.ring.g, C.leaf.leaves.material); }
      else if (what === 'fly') { C.fly.wings(Array(6).fill(0.12), Array(6).fill(0.10), { puff: 0.2 }); C.fly.bend(0); o = C.fly.group; o.scale.setScalar(1); C.fly.stands([0, 0, 0], Math.PI - 0.12, 1.45, 0); }
      else { const V = (x, y, z) => new THREE.Vector3(x, y, z); C.cat.show({ line: (k) => V(0.5 - k, 0.07 * Math.max(0, Math.sin(k * 5.2 - 0.6)) + 0.10 * Math.max(0, k - 0.8), 0), back: () => V(0, 1, 0.35), r: 0.115, age: 1, puff: 0.3 }); o = C.cat.mesh; o.position.set(0, 0, 0); }
      o.visible = true; S.seat.add(o); S.seat.rotation.set(...turn); S.g.updateMatrixWorld(true); const box = new THREE.Box3(), v = new THREE.Vector3(); o.traverse((q) => { if (!q.isMesh) return; const a = q.geometry.getAttribute('position'); for (let i = 0; i < a.count; i += 1) { if (q.isSkinnedMesh) { q.getVertexPosition(i, v); } else v.fromBufferAttribute(a, i); box.expandByPoint(v.applyMatrix4(q.matrixWorld)); } });
      box.min.y = box.max.y - (box.max.y - box.min.y) * top; const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), high = Math.max(size.y, size.x / ratio) / fill, far = Math.max(3, high * 4), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, ratio, 0.1, 400); cam.position.set(mid.x, mid.y, mid.z + far); S.g.children[0].position.z = mid.z - 40; S.g.children[0].scale.setScalar(4); S.g.children[0].position.y = mid.y - 40; cam.updateMatrixWorld(true); S.g.updateMatrixWorld(true);
      C.place.hour(C.place.mixed('morning', 'day', 0.5), { face: 0.5 }); const R = scene.renderer; for (let i = 0; i < 3; i += 1) { await new Promise((r) => setTimeout(r, 150)); R.render(scene.object3D, cam); } R.render(scene.object3D, cam); return R.domElement.toDataURL('image/png');
    }, [what, turn, fill, W / H, top]); cells.push(await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(W, H).toBuffer());
  }
} finally { await b.close(); }
const file = path.join(ROOT, 'app/assets/textures/madar_cards.webp'); await sharp({ create: { width: W * PICTURES.length, height: H, channels: 3, background: '#fff' } }).composite(cells.map((input, i) => ({ input, left: i * W, top: 0 }))).webp({ quality: 88, effort: 5 }).toFile(file); console.log(`madar_cards.webp ${W * PICTURES.length}x${H} ${Math.round((await fs.stat(file)).size / 1024)} KB`);
