// The fifteen round pictures on the cards of the lotus game in "मछली जल की रानी है"
// (app/src/builders/jalrani-khel.js), on one sheet of 6 x 3:
//   app/assets/textures/jalrani_cards.jpg
// They are photographs of the lesson's own things (the queen and her faces, the pond, the girl's hands) and of
// real models from the library (docs/CREDITS.md). The heap of sand is modelled here.
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/jalrani-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/jalrani_cards.jpg', CELL = 320, BIG = 960;
const SKY = ['#fdf1d6', '#eab877'], BLUE = ['#dff0f8', '#7fb2d4'], WATER = ['#a8e6e6', '#2a8a9c'], LEAF = ['#e9f3cf', '#9dbf6a'];
const FACE = { x: 0, y: 1.7, z: -1.5, roll: 0, phase: 0.6, amp: 0.6, turn: 0, arch: 0, round: 0, lid: 0, wide: 0.5, gill: 0.3, pale: 0, glit: 1, askew: 0, size: 1.3, crown: 1, left: 0.6, right: 0.6 };

/**
 * One picture each. `she`: how the queen stands, alone before a plain ground; `pond`: [step, second, look at (in the
 * set), how many metres high, what is not seen] with `she` if she stands otherwise; `model`: [file, turn, tip, roll, size, x, y], with
 * three eggs in it if it has `eggs`.
 */
const PICTURES = [
  { name: 'fish', she: { yaw: 0.98, pitch: 0.05, open: 0.35, smile: 1, low: 0.4, tilt: 0, crown: 0 }, at: [-0.07, 1.71], high: 0.98, sky: WATER },
  { name: 'cat', model: ['realcat', 0.32, 0.06, 0, 1.34, 0.02, 0.03], when: 0.52, light: 1.35, sky: LEAF },
  { name: 'hen', model: ['realhen', -0.9, 0.05, 0, 1.0, 0, -0.02], sky: SKY },
  { name: 'water', pond: [3, 3.1, [-0.42, 1.0, -1.5], 0.6, ['queen', 'kids', 'court']] },
  { name: 'milk', model: ['realmilkglass', 0.3, 0.16, 0, 0.92, 0, 0], light: 0.9, sky: ['#6fa9d8', '#24598f'] },
  { name: 'sand', sand: true, sky: BLUE },
  { name: 'scared', she: { yaw: 0.3, pitch: 0, open: 0.62, smile: -0.8, round: 0.75, low: 0, tilt: 0.2, wide: 1, left: 1, right: 1 }, at: [0.06, 1.76], high: 0.6, sky: ['#d6e8f4', '#6d93b8'] },
  { name: 'sleepy', she: { yaw: 0.3, pitch: -0.06, open: 0.12, smile: 0.4, round: 0.5, low: 0.5, tilt: 0.05, lid: 0.86, wide: 0, left: 0.1, right: 0.1, roll: -0.12 }, at: [0.06, 1.75], high: 0.6, sky: ['#cfc8ec', '#6a5fa8'] },
  { name: 'angry', she: { yaw: 0.3, pitch: -0.1, open: 0.0, smile: -1, round: 0, low: 0.3, tilt: -0.4, lid: 0.42, wide: 0, left: 1, right: 1 }, at: [0.06, 1.75], high: 0.6, sky: ['#fbd3b8', '#d8623c'] },
  { name: 'outside', pond: [5, 2.45, [1.12, 1.3, -1.5], 0.84, []] },
  { name: 'lotus', pond: [6, 12, [-1.5, 1.09, -1.8], 0.98, ['kids', 'court', 'friends']], she: { x: -1.42, y: 0.83, z: -1.62, yaw: 0.55, pitch: 0.1, open: 0.3, smile: 1, low: 0.4, tilt: 0, size: 1.12 } },
  { name: 'friends', pond: [6, 12, [-0.42, 0.86, -1.45], 0.98, ['kids', 'friends']] },
  { name: 'pond', pond: [6, 12, [-1.35, 1.2, -2.6], 1.75, ['queen', 'kids', 'court', 'friends', 'words']] },
  { name: 'nest', model: ['realnest', 0.3, 0.66, 0, 1.1, 0, -0.02], eggs: true, sky: LEAF },
  { name: 'house', model: ['realmudhouse', 0.6, 0.12, 0, 0.9, 0, -0.02], sky: BLUE },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=hin-nur-kavita-machhli&review=1&lang=hi`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(600);
};
/** In the page: how the queen is to stand, or nothing. */
const pose = (how) => page.evaluate((how) => { document.querySelector('[jalrani]').components.jalrani.fishPose = how ? { ...how, to: [0, how.y + 0.02, 0.22] } : null; }, how);
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => new Promise((done) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[jalrani]').components.jalrani, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3;
  const back = picture.sky && new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); if (back) { back.frustumCulled = false; back.renderOrder = -99; }
  const take = (scene, cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; };
  const camera = (from, at, high) => { const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  const hidden = [], hide = (o) => { if (o?.visible) { o.visible = false; hidden.push(o); } }, back2 = () => hidden.forEach((o) => { o.visible = true; });
  if (picture.she && !picture.pond) {
    const keep = c.queen.group, up = new Set(); for (let q = keep; q; q = q.parent) up.add(q); live.traverse((o) => { if (o.isMesh && o.visible) { let q = o; while (q && q !== keep) q = q.parent; if (!q) hide(o); } }); live.add(back); const o = c.set.position, aim = new V(picture.at[0] + o.x, picture.at[1] + o.y, -1.5 + o.z), url = take(live, camera(new V(aim.x, aim.y + 0.02, 0.6), aim, picture.high)); live.remove(back); back2(); done(url); return;
  }
  if (picture.pond) {
    const [, , at, high, not] = picture.pond, o = c.set.position, sets = { queen: [c.queen.group], kids: c.kids.both.map((w) => w.group), court: [c.court.mesh, c.court.frog.group ?? c.court.frog.mesh], friends: [c.friends.turtle, c.friends.snail, c.friends.flies], words: [] }; for (const n of not) for (const q of sets[n]) hide(q); for (const q of c.words.all.values()) hide(q); for (const q of c.game.root.children) if (q !== c.set && c.game.cards.some((k) => k.group === q)) hide(q); hide(c.game.bubble?.group ?? c.game.bubble); hide(c.game.paper);
    const aim = new V(at[0] + o.x, at[1] + o.y, at[2] + o.z), eye = new V(0, 1.26, 0.22), url = take(live, camera(eye, aim, high)); back2(); done(url); return;
  }
  const room = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.6), fill = new THREE.HemisphereLight('#e4ecff', '#c7a07c', 1.15), rim = new THREE.DirectionalLight('#ffe2b4', 1.5); key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim, back); room.environment = live.environment; room.environmentIntensity = 0.5; for (const l of [key, fill, rim]) l.intensity *= picture.light ?? 1; const cam = camera(new V(0, 0, 4), new V(0, 0, 0), 1.16);
  if (picture.sand) {
    // A heap of dry sand: a cone that has run down, every grain its own shade.
    const some = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, g = new THREE.PlaneGeometry(1.5, 1.2, 260, 210).rotateX(-Math.PI / 2), p = g.getAttribute('position'), hue = new Float32Array(p.count * 3), wave = (x, z) => 0.012 * Math.sin(x * 21 + z * 9) + 0.008 * Math.sin(x * 47 - z * 31) + 0.02 * Math.sin(x * 7.1 + 1) * Math.sin(z * 8.3); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z * 1.1), h = 0.56 * Math.max(0, 1 - Math.sqrt(r * r + 0.004) / 0.52) ** 1.08 + wave(x, z) * Math.min(1, r * 4); p.setY(i, h + 0.007 * (some(i, 1) - 0.5)); const v = 0.8 + 0.4 * some(i, 2), dark = some(i, 3) > 0.93 ? 0.55 : 1; hue.set([0.62 * v * dark, 0.4 * v * dark, 0.17 * v * dark], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(hue, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.position.set(0, -0.42, 0.2); m.rotation.x = 0.16; m.scale.set(1.25, 1.25, 1.5); room.add(m); done(take(room, cam)); return;
  }
  const [file, turn, tip, roll, size, x, y] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
  loader.load(`assets/models/${file}.glb`, ({ scene, animations }) => {
    const clip = animations[picture.clip ?? 0]; if (clip) { const m = new THREE.AnimationMixer(scene); m.clipAction(clip).play(); m.setTime(clip.duration * (picture.when ?? 0.3)); } scene.updateMatrixWorld(true); const g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); const turned = new THREE.Group(); turned.add(scene); turned.scale.setScalar(size / Math.max(long.x, long.y, long.z)); turned.rotation.y = turn; g.add(turned); if (picture.eggs) for (const [ex, ez, lean] of [[-0.13, 0.02, 0.5], [0.11, 0.07, -0.4], [0.02, -0.13, 0.2]]) { const egg = new THREE.Mesh(new THREE.SphereGeometry(0.105, 40, 28), new THREE.MeshStandardMaterial({ color: '#a9d6d8', roughness: 0.45 })); egg.scale.set(1, 0.96, 1.3); egg.rotation.y = lean; egg.position.set(ex, (long.y / 2) * turned.scale.x - 0.05, ez + 0.05); g.add(egg); } g.rotation.set(tip, 0, roll); g.position.set(x, y, 0); room.add(g);
    scene.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) { if (k.metalness !== undefined) k.metalness = 0; k.envMapIntensity = 0.6; } } }); setTimeout(() => done(take(room, cam)), 350);
  }, undefined, (e) => { console.error(String(e)); done(null); });
});
const parts = [], only = process.env.ONLY?.split(',');
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; await pose(picture.she ? { ...FACE, ...picture.she } : null); if (picture.pond) await go(picture.pond[0], picture.pond[1]); else await page.waitForTimeout(400);
  const url = await page.evaluate(shoot, { picture, BIG }); if (!url) throw new Error(`no picture of ${picture.name}`); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % 6) * CELL, top: Math.floor(i / 6) * CELL }); console.log(picture.name);
}
await browser.close(); await sharp({ create: { width: CELL * 6, height: CELL * 3, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 88 }).toFile(OUT); console.log(OUT);
