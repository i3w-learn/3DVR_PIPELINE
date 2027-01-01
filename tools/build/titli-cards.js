// The twelve round pictures on the cards of the game "Open the buds" in the Hindi rhyme "तितली रानी"
// (app/src/builders/phulwari-khel.js), on one sheet of 4 x 3:
//   app/assets/textures/titli_cards.jpg
// They are photographs of the lesson's own things (Titli Rani, her wings, the hibiscus, the nectar in her tongue)
// and of real models from the library (docs/CREDITS.md).
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/titli-cards.js        (ONLY=fish,cow: only these, into the sheet that is there)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/titli_cards.jpg', CELL = 320, BIG = 960, ACROSS = 4, DOWN = 3;
const DAY = ['#f6f3d8', '#a9c46c'], BLUE = ['#e2f1f8', '#86b7d6'], WATER = ['#8ad6e2', '#1f7399'], WARM = ['#fdf0d8', '#e6b478'], PALE = ['#fbf6ea', '#cdb79a'];

/** One picture each. `play`: [step, second, what of the lesson is seen, look from, look at, how many metres high] (places as differences from the thing); `model`: [file, turn, tip, roll, size, x, y]. */
const PICTURES = [
  { name: 'butterfly', play: ['queen', 'crown', ['titli'], [0, 0.12, 3], [0, 0.0, 0], 1.62], sky: DAY },
  { name: 'fish', model: ['realclownfish', 1.2, 0.05, 0.05, 1.05, 0, 0], sky: WATER },
  { name: 'cow', model: ['zebu', 0.75, 0.06, 0, 1.0, 0, 0], sky: DAY },
  { name: 'wings', play: ['wings', 'open', ['titli'], [0.2, 0.05, 4], [0.4, 0.0, 0], 1.62], sky: DAY },
  { name: 'wheels', model: ['realbicycle', 1.5708, 0, 0, 1.12, 0, 0], sky: BLUE },
  { name: 'shoes', model: ['realshoes', 0.7, 0.45, 0, 0.98, 0, 0], sky: BLUE },
  { name: 'flower', play: ['wings', 'open', ['hibiscus'], [0, 1.55, 2.2], [0, 0.03, 0.05], 0.98], sky: DAY },
  { name: 'chair', model: ['realplasticchair', 0.6, 0.14, 0, 0.98, 0, 0], sky: WARM },
  { name: 'car', model: ['realcar', 0.75, 0.22, 0, 1.06, 0, 0], sky: BLUE },
  { name: 'nectar', play: ['nectar', 'drop', ['titli', 'hibiscus', 'gold'], [-0.35, 0.5, 2.2], [0.03, -0.02, 0.02], 0.72], sky: DAY },
  { name: 'tea', model: ['realteacup', 0.5, 0.34, 0, 0.94, 0, 0], light: 0.8, sky: WARM },
  { name: 'milk', model: ['realmilkglass', 0.3, 0.2, 0, 0.96, 0, 0], light: 0.72, sky: ['#7fb0dc', '#1d4f8a'] },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=hin-nur-kavita-titli&review=1&lang=hi`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2000);
const plan = JSON.parse(await page.evaluate(() => document.querySelector('[phulwari]').components.phulwari.data.plan)), words = (act) => plan.steps.find((s) => s.act === act).lines[0].words;
const WHEN = { crown: words('queen')[3][1] + 0.75, open: words('wings')[1][0] + 0.75, drop: words('nectar')[1][0] + 0.75 };
const go = async (act, t) => {
  const step = plan.steps.findIndex((s) => s.act === act) + 1; for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(500);
};
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => new Promise((done) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[phulwari]').components.phulwari, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99;
  const take = (scene, cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; };
  const camera = (from, at, high) => { const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  if (picture.play) {
    const [, , what, from, at, high] = picture.play, all = { titli: [c.titli.group], hibiscus: [c.garden.heads.hibiscus.g], gold: [c.air.dust.mesh] }, keep = what.flatMap((n) => all[n]), hidden = [], hide = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } }, inside = (o, k) => { for (let q = o; q; q = q.parent) if (q === k) return true; return false; };
    live.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible && !keep.some((k) => inside(o, k))) hide(o); }); if (what.includes('gold')) c.air.dust.mesh.visible = true;
    const middle = new V(); if (what[0] === 'titli') { c.titli.group.updateWorldMatrix(true, true); c.titli.head.getWorldPosition(middle); if (picture.name !== 'nectar') middle.y -= 0.12; } else keep[0].getWorldPosition(middle);
    if (picture.name === 'nectar') middle.lerp(c.titli.tongue(0.35, new V(), live), 0.6); const aim = middle.clone().add(new V(...at)), eye = middle.clone().add(new V(...from)); live.add(back); const fog = live.fog; live.fog = null; const url = take(live, camera(eye, aim, high)); live.fog = fog; live.remove(back); hidden.forEach((o) => { o.visible = true; }); done(url); return;
  }
  const room = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.6), fill = new THREE.HemisphereLight('#e4ecff', '#c7a07c', 1.15), rim = new THREE.DirectionalLight('#ffe2b4', 1.5); key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim, back); room.environment = live.environment; room.environmentIntensity = 0.5; for (const l of [key, fill, rim]) l.intensity *= picture.light ?? 1; const cam = camera(new V(0, 0, 4), new V(0, 0, 0), 1.16);
  const [file, turn, tip, roll, size, x, y] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
  loader.load(`assets/models/${file}.glb`, ({ scene, animations }) => {
    const clip = animations[0]; if (clip) { const m = new THREE.AnimationMixer(scene); m.clipAction(clip).play(); m.setTime(clip.duration * 0.3); } scene.updateMatrixWorld(true); const g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); const turned = new THREE.Group(); turned.add(scene); turned.scale.setScalar(size / Math.max(long.x, long.y, long.z)); turned.rotation.y = turn; g.add(turned); g.rotation.set(tip, 0, roll); g.position.set(x, y, 0); room.add(g);
    scene.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) { if (k.metalness !== undefined) k.metalness = 0; k.envMapIntensity = 0.6; } } }); setTimeout(() => done(take(room, cam)), 350);
  }, undefined, (e) => { console.error(String(e)); done(null); });
});
const parts = [], only = process.env.ONLY?.split(',');
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; if (picture.play) await go(picture.play[0], WHEN[picture.play[1]]);
  const url = await page.evaluate(shoot, { picture, BIG }); if (!url) throw new Error(`no picture of ${picture.name}`); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % ACROSS) * CELL, top: Math.floor(i / ACROSS) * CELL }); console.log(picture.name);
}
await browser.close(); const size = { width: CELL * ACROSS, height: CELL * DOWN }, ground = only && fs.existsSync(OUT) ? sharp(await sharp(OUT).toBuffer()) : sharp({ create: { ...size, channels: 3, background: '#ffffff' } }); fs.writeFileSync(OUT, await ground.composite(parts).jpeg({ quality: 88 }).toBuffer()); console.log(OUT);
