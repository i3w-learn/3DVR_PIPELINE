// The thirteen round pictures on the cards of the game in "The Hare and the Tortoise"
// (app/src/builders/pagdandi-khel.js), on one sheet of 5 x 3:
//   app/assets/textures/pagdandi_cards.jpg
// They are photographs of the lesson's own animals and places; only the carrot and the fish are models from
// the library (docs/CREDITS.md). The app must be running, and Google Chrome is needed:
//   PORT=5433 node tools/serve.js      and then
//   BASE=http://localhost:5433/app/ node tools/build/pagdandi-cards.js      (ONLY=eats,swims keeps the others)
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5433/app/', OUT = process.env.OUT ?? 'app/assets/textures/pagdandi_cards.jpg', CELL = 320, BIG = 960, COLS = 5, ROWS = 3;
const GREEN = ['#f0f3c8', '#8fb35e'], BLUE = ['#e2f1fa', '#74a9d6'], SAND = ['#fff0cf', '#e2ae66'], ROSE = ['#ffe6d2', '#e8895a'], WATER = ['#a9e4ea', '#2b87a4'], NIGHT = ['#cfc8f0', '#5f5aa6'];
/**
 * One picture each. `pose`: [who, code that gives its pose] before a plain ground, `at` the middle [x, y, z] and `high` how many metres it shows;
 * `dim`: less light, for the pale fur; `scene`: [step, second] a piece of the play itself; `model`: a model of the library in it: [file, place, size, turn].
 */
const PICTURES = [
  { name: 'hare', dim: 0.74, pose: ['hare', "A.stand({ ...A.EASY, smile: 0.9 }, 0, -2.6, -0.45, eye)"], at: [0.02, 1.42, -2.5], high: 1.36, sky: GREEN },
  { name: 'tortoise', pose: ['tort', "A.rest({ smile: 1, neck: [0.1, 0.8] }, 0, -2.6, 0.55, eye)"], at: [0.12, 0.78, -2.4], high: 1.25, sky: SAND },
  { name: 'snail', pose: ['snail', "A.snail({ x: 0, y: 0.36, z: -2.6, yaw: -0.7, flag: 0.35, look: eye })"], at: [0.0, 0.76, -2.5], high: 0.98, sky: BLUE },
  { name: 'slowly', dim: 0.86, scene: [3, 2.75], who: 'tort', off: [0.3, 0.12, 0], high: 1.75 },
  { name: 'flies', pose: ['mynah', "({ ...F.STILL, x: 0, y: 1.0, z: -2.6, yaw: -0.75, fly: 1, glad: 0, beat: 0.03, look: eye, head: [0.35, -0.1, 0] })"], at: [0, 1.32, -2.6], high: 0.98, sky: BLUE },
  { name: 'jumps', pose: ['frog', "({ ...F.STILL, x: 0, y: 0.8, z: -2.6, yaw: -0.8, hop: 0.24, pitch: -0.35, look: eye, head: [0.4, -0.1, 0] })"], at: [0, 1.22, -2.6], high: 0.94, sky: GREEN },
  { name: 'sleeps', dim: 0.74, scene: [5, 9.0], who: 'hare', off: [-0.16, 0.14, 0], high: 0.98 },
  { name: 'eats', dim: 0.74, pose: ['hare', "A.stand({ ...A.EASY, jaw: 0.35, smile: 0.7, eyes: { lid: 1, happy: 1 }, handL: [0.07, 0.8, 0.27, 1], handR: [-0.08, 0.74, 0.26, 1] }, 0, -2.6, -0.45, eye)"], at: [0.03, 1.3, -2.4], high: 1.36, sky: ROSE, model: ['realcarrot', [-0.12, 0.93, -2.1], 0.46, [0.5, 0.4, 2.45]] },
  { name: 'swims', at: [0, 1.2, -2.6], high: 1.0, sky: WATER, model: ['realgoldfish', [0, 1.2, -2.6], 0.95, [0, 1.35, 0]] },
  { name: 'frog', pose: ['frog', "({ ...F.STILL, x: 0, y: 0.8, z: -2.6, yaw: -0.35, look: eye, head: [0.2, 0, 0], jaw: 0.2 })"], at: [0, 0.96, -2.5], high: 0.66, sky: BLUE },
  { name: 'trying', scene: [7, 5.3], who: 'tort', off: [0.4, 0.2, 0], high: 1.5 },
  { name: 'sleep', dim: 0.74, pose: ['hare', "({ ...A.asleep(1), x: 0, y: 0.6, z: -2.6 })"], at: [-0.12, 0.98, -2.4], high: 0.98, sky: NIGHT },
  { name: 'show off', dim: 0.74, pose: ['hare', "A.stand({ ...A.PROUD, head: [0.1, -0.35, 0.1], eyes: { lid: 1, happy: 1 }, smile: 1, handL: [0.05, 0.74, 0.17, 1], palmL: [0.1, -0.9, 0] }, 0, -2.6, -0.5, eye)"], at: [0.02, 1.36, -2.5], high: 1.36, sky: ROSE },
];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=eng-lkg-story-hare-tortoise&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(600);
};
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = async ({ picture, BIG }) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[pagdandi]').components.pagdandi, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3, A = await import('/app/src/builders/pagdandi-late.js').then(() => import('/app/src/builders/pagdandi-acts.js')), F = await import('/app/src/builders/pagdandi-friends.js'), hidden = [], hide = (o) => { if (o?.visible) { o.visible = false; hidden.push(o); } };
  const take = (cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); const shine = renderer.toneMappingExposure, glow = c.hare.u.filled.value; renderer.toneMappingExposure = shine * (picture.dim ?? 1); if (picture.dim) c.hare.u.filled.value = 0; renderer.render(live, cam); renderer.toneMappingExposure = shine; c.hare.u.filled.value = glow; const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; }, camera = (at, high) => { const from = new V(0, Math.max(1.26, at.y + 0.12), 0.22), far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  for (const w of c.words.all) hide(w.group); hide(c.words.mist); hide(c.game.root);
  if (picture.scene) { const who = c[picture.who], at = who.spot(picture.who === 'tort' ? 'body' : 'chest', new V()).add(c.set.position).add(new V(...picture.off)), url = take(camera(at, picture.high)); hidden.forEach((o) => { o.visible = true; }); return url; }
  // Before a plain ground: only the one who is meant.
  const was = c.set.position.clone(), eye = [0, 1.3, 0.22], back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99;
  c.set.position.set(0, 0, 0); let keep = null; if (picture.pose) { const [who, code] = picture.pose, pose = new Function('A', 'F', 'eye', `return ${code}`)(A, F, eye), friend = c.friends.all[who], to = new V(...eye); if (friend) { friend.show(pose, { clock: 1, lid: 0, spot: to, warm: 0, near: 1 }); keep = friend.space; } else { c[who].show(pose, { clock: 1.1, lid: 0, spot: to }); keep = c[who].space; keep.visible = true; if (who === 'hare') c.hare.body.near(1); } }
  c.root.updateMatrixWorld(true); const up = new Set(); for (let q = keep; q; q = q.parent) up.add(q); live.traverse((o) => { if ((o.isMesh || o.isSprite || o.isPoints) && o.visible) { let q = o; while (q && q !== keep) q = q.parent; if (!q) hide(o); } }); live.add(back); let g = null;
  if (picture.model) { const [file, at, size, turn] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco); const { scene } = await loader.loadAsync(`assets/models/${file}.glb`); scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); g = new THREE.Group(); g.add(scene); g.scale.setScalar(size / Math.max(long.x, long.y, long.z)); g.position.set(...at); g.rotation.set(...turn); live.add(g); scene.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) if (k.metalness !== undefined) k.metalness = 0; } }); c.root.updateMatrixWorld(true); g.updateMatrixWorld(true);
    // The play goes on while the model is fetched: stand him up once more.
    if (picture.pose) { const [who, code] = picture.pose, pose = new Function('A', 'F', 'eye', `return ${code}`)(A, F, eye); c.set.position.set(0, 0, 0); c[who]?.show(pose, { clock: 1.1, lid: 0, spot: new V(...eye) }); c.root.updateMatrixWorld(true); } live.traverse((o) => { if (o.isMesh && o.visible && o !== back) { let q = o; while (q && q !== keep && q !== g) q = q.parent; if (!q) hide(o); } }); }
  const url = take(camera(new V(...picture.at), picture.high)); live.remove(back); if (g) live.remove(g); hidden.forEach((o) => { o.visible = true; }); c.set.position.copy(was); return url;
};
const only = process.env.ONLY?.split(','), parts = []; if (only) parts.push({ input: await fs.readFile(OUT), left: 0, top: 0 });
for (const [i, picture] of PICTURES.entries()) { if (only && !only.includes(picture.name)) continue; if (picture.scene) await go(...picture.scene); else await go(1, 6.5); const url = await page.evaluate(shoot, { picture, BIG }); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL }); console.log(picture.name); }
await browser.close(); const sheet = await sharp({ create: { width: CELL * COLS, height: CELL * ROWS, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 88 }).toBuffer(); await fs.writeFile(OUT, sheet); console.log(OUT);
