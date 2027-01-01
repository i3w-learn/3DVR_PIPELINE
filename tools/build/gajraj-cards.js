// The ten round pictures on the cards of the game in "हाथी राजा कहाँ चले" (app/src/builders/gajraj-khel.js), on one
// sheet of 5 x 2:
//   app/assets/textures/gajraj_cards.webp
// They are photographs of the lesson's own things (the king, his trunk, his food, the chair as it bends) and of real
// models from the library (docs/CREDITS.md); the brass bell and the stones are modelled here. The order is that of GAME.names in
// tools/build/kavitahathi.js. The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/gajraj-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/gajraj_cards.webp', CELL = 320, BIG = 960, COLS = 5;
const SKY = ['#fdf1d6', '#eab877'], BLUE = ['#e3f1f8', '#86b6d6'], LEAF = ['#eef5d6', '#a6c470'], ROSE = ['#fdeadb', '#e2a283'];

/** One picture each. `play`: [step, second, what of the lesson is seen, look from, look at, how many metres high], as the lane counts; `head`: look at the king's head, moved so far; `model`: [file, turn, tip, roll, size, x, y]. */
const PICTURES = [
  { name: 'elephant', play: [2, 0.3, ['king'], [2.9, 0.15, 4.0], [-0.10, -0.62, -0.25], 3.75], head: true, sky: BLUE },
  { name: 'cat', model: ['realcat', -0.15, 0.04, 0, 1.18, 0.02, 0.0], at: 0.42, light: 2.0, sky: ROSE },
  { name: 'frog', model: ['realfrog', 0.6, 0.12, 0, 0.98, 0, -0.02], light: 0.8, sky: LEAF },
  { name: 'trunk', play: [1, 'hail', ['king'], [4.6, 0.1, 1.6], [0.16, 0.20, 0.66], 2.0], head: true, sky: BLUE },
  { name: 'bat', model: ['realcricketbat', 0.35, 0.0, 0.7, 1.14, 0, 0], sky: LEAF },
  { name: 'bell', bell: true, sky: ROSE },
  { name: 'food', play: [5, 2.8, ['khana'], [2.0, 2.15, -0.8], [2.28, 0.52, -2.60], 1.0], sky: LEAF },
  { name: 'stones', stones: true, light: 0.9, sky: BLUE },
  { name: 'shoe', model: ['realshoes', 0.7, 0.45, 0, 0.98, 0, 0], sky: SKY },
  { name: 'chair', play: [7, 3.3, ['kursi'], [-0.6, 1.5, 0.6], [1.86, 0.66, -4.0], 2.25], sky: SKY },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=hin-nur-kavita-hathi&review=1&lang=hi`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
// For the caption bar the whole lane would stand higher (`clear` in gajraj.js), and out of these pictures.
await page.evaluate(() => { document.querySelector('[gajraj]').components.gajraj.clear = () => 0; });
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(500);
};
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => new Promise((done) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = [...document.querySelectorAll('[gajraj]')].map((e) => e.components.gajraj)[0], el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99;
  const take = (scene, cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; };
  const camera = (from, at, high) => { const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  if (picture.play) {
    const [, , what, from, at, high] = picture.play, all = { king: c.hathi.place, khana: c.khana.group, kursi: c.kursi.group }, keep = what.map((n) => all[n]), hidden = [], hide = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } };
    // Everything that is not an ancestor or a part of what is wanted steps aside for one picture.
    const mine = new Set(); for (const k of keep) { k.traverse((o) => mine.add(o)); for (let q = k; q; q = q.parent) mine.add(q); } live.traverse((o) => { if (!mine.has(o) && (o.isMesh || o.isPoints || o.isSprite || o.isLine)) hide(o); });
    const off = c.set.position, P = (l) => new V(l[0] + off.x, l[1], l[2] + off.z); let eye, aim; if (picture.head) { const h = c.chaal.point('head', 0, 0, 0, new V()), turn = c.hathi.place.rotation.y; aim = h.clone().add(new V(...at)); eye = h.clone().add(new V(...from)); void turn; } else { aim = P(at); eye = P(from); }
    live.add(back); const cam = camera(eye, aim, high), fog = live.fog; live.fog = null; const url = take(live, cam); live.fog = fog; live.remove(back); hidden.forEach((o) => { o.visible = true; }); done(url); return;
  }
  const room = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.6), fill = new THREE.HemisphereLight('#e4ecff', '#c7a07c', 1.15), rim = new THREE.DirectionalLight('#ffe2b4', 1.5); key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim, back); room.environment = live.environment; room.environmentIntensity = 0.5; for (const l of [key, fill, rim]) l.intensity *= picture.light ?? 1; const cam = camera(new V(0, 0, 4), new V(0, 0, 0), 1.16);
  if (picture.bell) {
    // A brass bell as on his neck: a ring on top, two worked bands, the clapper below; a red cord with a knot.
    const g = new THREE.Group(), brass = new THREE.MeshPhysicalMaterial({ color: '#e0a02e', metalness: 0.9, roughness: 0.26, envMapIntensity: 2.6, clearcoat: 0.4 }), prof = [[0, 0.30], [0.075, 0.29], [0.105, 0.23], [0.19, 0.17], [0.235, 0.05], [0.255, -0.10], [0.31, -0.22], [0.345, -0.265], [0.345, -0.29], [0.315, -0.295], [0.29, -0.26], [0, -0.22]].map(([x, y]) => new THREE.Vector2(x, y)); prof.reverse();
    const lathe = new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(70), 60), add = (geometry, y, m = brass, turn = 0) => { const mesh = new THREE.Mesh(geometry, m); mesh.position.y = y; mesh.rotation.y = turn; g.add(mesh); return mesh; }; add(lathe, 0); brass.side = THREE.DoubleSide; add(new THREE.TorusGeometry(0.062, 0.021, 12, 32), 0.345); for (const [r, y] of [[0.243, 0.0], [0.250, -0.05], [0.318, -0.235]]) add(new THREE.TorusGeometry(r, 0.011, 10, 60).rotateX(Math.PI / 2), y); add(new THREE.SphereGeometry(0.062, 24, 16), -0.335);
    add(new THREE.TorusGeometry(0.075, 0.022, 10, 32), 0.430, new THREE.MeshStandardMaterial({ color: '#c5283a', roughness: 0.8 }), Math.PI / 2); g.rotation.set(0.14, 0, -0.20); g.position.y = -0.03; g.scale.setScalar(1.08); room.add(g); done(take(room, cam)); return;
  }
  if (picture.stones) {
    // Five river stones, grey and brown, worn round by the water, with a pale vein through two of them.
    const g = new THREE.Group(), wave = (v, k) => Math.sin(v.x * 3.1 + k) * Math.sin(v.y * 2.7 + k * 1.7) * Math.sin(v.z * 3.3 + k * 2.3); [[-0.22, -0.13, 0.05, 0.25, '#8b8d90', 1], [0.20, -0.15, 0.08, 0.23, '#a48a70', 2], [0.0, -0.21, 0.26, 0.155, '#c4bfb4', 3], [0.0, 0.12, -0.02, 0.215, '#74797f', 4], [0.36, -0.23, 0.20, 0.10, '#8e6a50', 5]].forEach(([x, y, z, r, color, k]) => {
      const geometry = new THREE.IcosahedronGeometry(1, 40), at = geometry.getAttribute('position'), v = new V(), col = new Float32Array(at.count * 3), A = new THREE.Color(color), C = new THREE.Color(); for (let i = 0; i < at.count; i += 1) { v.fromBufferAttribute(at, i); const n = wave(v, k * 3), m = wave(v.clone().multiplyScalar(5.5), k), fine = wave(v.clone().multiplyScalar(23), k + 2); C.copy(A).multiplyScalar(0.94 + 0.22 * m + 0.16 * fine); const vein = Math.exp(-(((v.y * 0.8 + v.x * 0.5 + 0.12 * Math.sin(v.z * 4 + k)) * 16) ** 2)); if (k === 1 || k === 4) C.lerp(new THREE.Color('#e9e4da'), 0.7 * vein); col.set([C.r, C.g, C.b], i * 3); v.multiplyScalar(1 + 0.20 * n + 0.012 * m + 0.004 * fine); at.setXYZ(i, v.x, v.y * 0.74, v.z * 0.9); } geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })); mesh.scale.setScalar(r); mesh.position.set(x, y, z); mesh.rotation.set(0.2 * k, k, 0.12 * Math.sin(k * 2)); g.add(mesh); }); g.position.set(-0.04, 0.08, 0); g.scale.setScalar(1.12); g.rotation.x = 0.25; room.add(g); done(take(room, cam)); return;
  }
  const [file, turn, tip, roll, size, x, y] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
  loader.load(`assets/models/${file}.glb`, ({ scene, animations }) => {
    const clip = animations[0]; if (clip) { const m = new THREE.AnimationMixer(scene); m.clipAction(clip).play(); m.setTime(clip.duration * (picture.at ?? 0.3)); } scene.updateMatrixWorld(true); const g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); const turned = new THREE.Group(); turned.add(scene); turned.scale.setScalar(size / Math.max(long.x, long.y, long.z)); turned.rotation.y = turn; g.add(turned); g.rotation.set(tip, 0, roll); g.position.set(x, y, 0); room.add(g);
    scene.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) { if (k.metalness !== undefined) k.metalness = 0; k.envMapIntensity = 0.6; } } }); setTimeout(() => done(take(room, cam)), 350);
  }, undefined, (e) => { console.error(String(e)); done(null); });
});
const plan = JSON.parse(await page.evaluate(() => { const p = document.querySelector('[gajraj]').components.gajraj.data.plan; return typeof p === 'string' ? p : JSON.stringify(p); })), hail = plan.steps[0].at.hails ?? plan.steps[0].at.greets ?? 11, parts = [], only = process.env.ONLY?.split(',');
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; if (picture.play) await go(picture.play[0], picture.play[1] === 'hail' ? hail + 1.6 : picture.play[1]);
  const url = await page.evaluate(shoot, { picture, BIG }); if (!url) throw new Error(`no picture of ${picture.name}`); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL }); console.log(picture.name);
}
await browser.close(); await sharp({ create: { width: CELL * COLS, height: CELL * 2, channels: 3, background: '#ffffff' } }).composite(parts).webp({ quality: 88 }).toFile(OUT); console.log(OUT);
