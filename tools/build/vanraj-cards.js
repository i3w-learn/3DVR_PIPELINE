// The thirteen round pictures on the cards of the lamp game in "The Lion and the Mouse" (app/src/builders/vanraj-khel.js), on one sheet of 5 x 3:
//   app/assets/textures/vanraj_cards.webp
// They are photographs of the lesson's own things: the lion with his faces, the mouse, the net, a leaf of the tree, the mynah and the deer of the clearing.
// Only the rain is modelled here. The app must be running, and Google Chrome is needed:
//   PORT=5443 node tools/serve.js      and then
//   BASE=http://localhost:5443/app/ node tools/build/vanraj-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5443/app/', OUT = process.env.OUT ?? 'app/assets/textures/vanraj_cards.webp', CELL = 320, BIG = 960, COLS = 5, ROWS = 3;
const SKY = ['#fff0cf', '#e9b46c'], LEAF = ['#eef3cc', '#a9bf6c'], BLUE = ['#e2f1f8', '#86b6d6'], RED = ['#ffd9b8', '#d9683c'], NIGHT = ['#cfc8ec', '#6a5fa8'], DEEP = ['#cfe6ee', '#5b93b4'];

/** One picture each: the step and second the lesson stands at; `only`: what of it is seen before a plain ground (else all of it); `at`: the middle, `high`: how many metres. */
const PICTURES = [
  { name: 'lion', step: 1, t: 1.6, only: ['lion'], look: 'head', at: [0.05, 0.03], high: 1.32, sky: LEAF, face: 'WARM' },
  { name: 'mouse', step: 1, t: 1.6, only: ['mouse'], look: 'mouse', at: [0.02, 0.235], high: 0.58, sky: SKY },
  { name: 'deer', step: 1, t: 1.6, only: [], look: 'deer', at: [0, 0], high: 1.0, sky: LEAF },
  { name: 'angry', step: 1, t: 1.6, only: ['lion'], look: 'head', at: [0.05, 0.03], high: 1.32, sky: RED, face: 'CROSS' },
  { name: 'happy', step: 1, t: 1.6, only: ['lion'], look: 'head', at: [0.05, 0.03], high: 1.32, sky: SKY, face: 'JOY' },
  { name: 'sleepy', step: 2, t: 7.5, only: ['lion'], look: 'head', at: [0.06, 0.0], high: 1.34, sky: NIGHT },
  { name: 'net', step: 7, t: 6.5, only: ['net'], look: 'net', high: 1.72, sky: DEEP },
  { name: 'leaf', step: 1, t: 1.6, only: ['leaf'], look: 'leaf', high: 0.18, sky: SKY },
  { name: 'rain', rain: true, step: 1, t: 1.6, only: [], sky: BLUE },
  { name: 'bird', step: 1, t: 1.1, only: ['mynah'], look: 'mynah', at: [0, 0.03], high: 0.46, sky: BLUE },
  { name: 'everyone', step: 13, t: 1.4, look: 'head', at: [-0.02, 0.2], high: 1.75 },
  { name: 'onlybig', step: 1, t: 1.6, only: ['lion'], look: 'head', at: [0.05, -0.12], high: 1.75, sky: SKY, face: 'WARM' },
  { name: 'nobody', step: 1, t: 1.6, but: ['lion', 'mouse', 'mynah', 'squirrel', 'deer', 'net', 'lamps'], look: 'rock', high: 1.7 },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=eng-lkg-story-lion-mouse&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(2000);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(250);
};
/** In the page: gives the lion one face for all this picture. */
const faceOf = (name) => page.evaluate(async (name) => {
  const c = [...document.querySelectorAll('[vanraj]')][0].components.vanraj; c.lionIn0 ??= c.lionAt; if (!name) { c.lionAt = c.lionIn0; return; }
  const m = await import(new URL('src/builders/vanraj-acts.js', location.href).href), two = (v) => (Array.isArray(v) ? v : [v, v]), f = { ...m.WARM, ...m[name], ...(name === 'CROSS' ? { puff: 1.3, corner: -0.9, cross: 0.8 } : {}) }; c.lionAt = (...a) => { const s = c.lionIn0(...a); s.pose.face = { ...s.pose.face, ...f, open: two(f.open), arc: two(f.arc ?? 0), turn: two(0), flat: two(name === 'CROSS' ? 0.4 : 0), look: s.pose.face.look }; s.pose.head = [...s.pose.head]; return s; };
}, name ?? null);
/** A deer of the same kind as those at the water, but whole: they are made light for the distance. */
await page.evaluate(() => new Promise((done) => { const e = document.createElement('a-entity'); e.addEventListener('model-loaded', () => { const o = e.getObject3D('mesh'), THREE = AFRAME.THREE, mixer = new THREE.AnimationMixer(o), clip = o.animations.find((a) => /Idle/i.test(a.name) && !/Eat/i.test(a.name)) ?? o.animations[0]; mixer.clipAction(clip).play(); mixer.setTime(0.4); window.__deer = o; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true), s = b.getSize(new THREE.Vector3()), g = new THREE.Group(); e.object3D.remove(o); g.add(o); g.scale.setScalar(1.25 / s.y); g.rotation.y = -0.75; window.__deer = g; document.title = o.animations.map((a) => a.name).join(); done(); }, { once: true }); e.setAttribute('gltf-model', 'url(assets/models/realdeer.glb)'); document.querySelector('a-scene').appendChild(e); }));
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => new Promise((done) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = [...document.querySelectorAll('[vanraj]')][0].components.vanraj, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3, parts = { lion: [c.lion.root], mouse: [c.mouse.root], deer: c.friends.deer.map((d) => d?.g), mynah: [c.friends.mynah], squirrel: [c.friends.squirrel], net: [c.net.group], lamps: [c.lamps.mesh], leaf: [c.place.loose[0]] };
  const hidden = [], hide = (o) => { if (o?.visible) { o.visible = false; hidden.push(o); } }, extra = [], made = (o) => { live.add(o); extra.push(o); return o; };
  const grown = picture.look === 'leaf' && c.place.loose[0]; const keepLeaf = grown && { p: grown.position.clone(), r: grown.rotation.clone(), v: grown.visible }; if (grown) { grown.visible = true; grown.position.set(0, 1.2, -2); grown.rotation.set(1.15, 0.5, 0.25); grown.updateMatrixWorld(true); }
  if (picture.only) { const keep = new Set(), up = new Set(); for (const n of picture.only) for (const o of parts[n]) { if (!o) continue; o.traverse((q) => keep.add(q)); for (let q = o; q; q = q.parent) up.add(q); } live.traverse((o) => { if ((o.isMesh || o.isSprite) && o.visible && !keep.has(o)) hide(o); }); if (picture.only.includes('net')) hide(c.net.cordMesh); }
  for (const n of picture.but ?? []) for (const o of parts[n]) hide(o); if (!picture.only) { for (const g of c.words.all.values()) hide(g); for (const l of c.place.loose) hide(l); hide(c.khel.root); }
  if (picture.sky) made(new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec4 p; void main() { p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; }', fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec4 p; void main() { vec2 q = p.xy / p.w; gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.35, length(q - vec2(-0.15, 0.25)))), 1.0);\n#include <colorspace_fragment>\n}' }))).renderOrder = -100;
  let deer = null; if (picture.look === 'deer') { deer = window.__deer; live.add(deer); deer.updateMatrixWorld(true); }
  let at = new V(), from = new V(0, 1.26, 0.22), high = picture.high ?? 1;
  if (picture.rain) { at.set(0, 0, -3); from.set(0, 0, 0); high = 2; const cloud = new THREE.MeshLambertMaterial({ color: '#f4f7fb' }), grey = new THREE.MeshLambertMaterial({ color: '#c3cfdd' }), drop = new THREE.MeshLambertMaterial({ color: '#2f86c9', emissive: '#1c5f9c', emissiveIntensity: 0.5 }); for (const [x, y, r, m] of [[-0.42, 0.34, 0.27, cloud], [-0.12, 0.5, 0.36, cloud], [0.26, 0.42, 0.31, cloud], [0.52, 0.28, 0.22, grey], [0.05, 0.24, 0.3, grey], [-0.58, 0.24, 0.17, grey]]) { const o = made(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), m)); o.position.set(x, y, -3); o.scale.set(1, 0.86, 0.7); } for (const [x, y] of [[-0.5, -0.14], [-0.22, -0.02], [0.06, -0.16], [0.34, -0.03], [0.58, -0.17], [-0.36, -0.46], [-0.08, -0.52], [0.22, -0.44], [0.47, -0.54], [0.05, -0.8]]) { const p = []; for (let i = 0; i <= 12; i += 1) { const s = i / 12; p.push(new THREE.Vector2(0.062 * Math.sin(Math.PI * s) * (1 - s) ** 0.55 * 1.7, -0.08 + 0.23 * s)); } const o = made(new THREE.Mesh(new THREE.LatheGeometry(p, 20), drop)); o.position.set(x, y, -2.8); } }
  else { const o = { head: c.lion.headAt, mouse: c.mouse.root, deer, mynah: c.friends.mynah, leaf: grown, net: null, rock: null }[picture.look]; if (o) o.getWorldPosition(at); if (picture.look === 'net') at.set(0.14, 1.27, -2.05).add(c.set.position); if (picture.look === 'rock') at.set(0.1, 0.95, -2.4).add(c.set.position); if (picture.look === 'deer') { const box = new THREE.Box3().setFromObject(o, true); box.getCenter(at); from.set(at.x, at.y + 0.25, at.z + 5); picture.high = high = 1.12 * Math.max(box.max.y - box.min.y, box.max.x - box.min.x); } if (picture.look === 'mynah') from.set(at.x + 1.6, at.y + 0.15, at.z + 2.55); if (picture.look === 'leaf') from.set(0, 1.35, 0); at.x += picture.at?.[0] ?? 0; at.y += picture.at?.[1] ?? 0; }
  const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); for (const o of extra) if (o.renderOrder === -100) { o.position.copy(at).sub(from).normalize().multiplyScalar(30).add(from); o.lookAt(from); o.updateMatrixWorld(true); }
  const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = true; renderer.render(live, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false);
  if (deer) live.remove(deer); for (const o of hidden) o.visible = true; for (const o of extra) { live.remove(o); o.geometry.dispose(); o.material.dispose(); } if (grown) { grown.position.copy(keepLeaf.p); grown.rotation.copy(keepLeaf.r); grown.visible = keepLeaf.v; } done(url);
});
const cells = []; for (const [i, picture] of PICTURES.entries()) { await go(picture.step, picture.t); await faceOf(picture.face); await page.waitForTimeout(200); const url = await page.evaluate(shoot, { picture, BIG }); cells.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL).removeAlpha().toBuffer(), left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL }); }
await browser.close(); await sharp({ create: { width: COLS * CELL, height: ROWS * CELL, channels: 3, background: '#f3d9a4' } }).composite(cells).webp({ quality: 88 }).toFile(OUT); console.log(OUT);
