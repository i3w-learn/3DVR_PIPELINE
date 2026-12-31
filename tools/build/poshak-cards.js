// The pictures on the cards of the game "Which one fits?" in "Our clothes" (app/src/builders/poshak-khel.js), on one sheet of 4 x 3:
//   app/assets/textures/poshak_cards.webp
// They are photographs of the lesson's own clothes as they hang on the line; the saree is the one that mother wears. The order is that of NAMES in tools/build/clothes.js.
// The app must be running, and Google Chrome is needed:
//   PORT=5663 node tools/serve.js      and then
//   BASE=http://localhost:5663/app/ node tools/build/poshak-cards.js        (ONLY=kurta,cap: only these, into the sheet that is there)
import fs from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5663/app/', OUT = 'app/assets/textures/poshak_cards.webp', CELL = 320, BIG = 960, ACROSS = 4, DOWN = 3;
const SKY = ['#dff1fb', '#a9d3ec'], SAND = ['#fff4d8', '#f6d797'], MINT = ['#e9f7e2', '#b4dcae'], ROSE = ['#ffeae2', '#f7bfae'], LILAC = ['#eeeafb', '#c3bbe8'];
/** `at`: [step, second]; `what`: pieces on the line, or a thing or person; `mid`: how far to the side and down the picture's middle lies from the first one's middle, `high`: how many metres of the set it shows. */
const PICTURES = [
  { name: 'kurta', at: [4, 1.5], what: ['kurta'], mid: [0, -0.02], high: 0.7, sky: SKY },
  { name: 'uniform', at: [6, 1.6], what: ['shirt', 'shorts'], mid: [0, -0.135], high: 0.8, sky: SAND },
  { name: 'raincoat', at: [11, 1.4], what: ['raincoat'], mid: [0, -0.02], high: 0.7, sky: LILAC },
  { name: 'saree', at: [6, 9.4], what: ['ma'], mid: [0, 0.8], high: 1.7, sky: MINT },
  { name: 'cap', at: [9, 2.5], what: ['capG'], mid: [0.018, 0.004], high: 0.36, sky: SKY },
  { name: 'shirt', at: [7, 3.0], what: ['check'], mid: [0, 0], high: 0.6, sky: ROSE },
  { name: 'sweater', at: [9, 1.3], what: ['sweater'], mid: [0, -0.045], high: 0.72, sky: SKY },
  { name: 'mittens', at: [9, 5.3], what: ['mitten'], mid: [0, -0.006], high: 0.245, sky: SAND },
  { name: 'tshirt', at: [2, 1.2], what: ['tee'], mid: [0, -0.04], high: 0.76, sky: ROSE },
  { name: 'umbrella', at: [11, 3.4], what: ['umbrella'], mid: [0, -0.07], high: 0.62, sky: SKY, low: 0.12 },
  { name: 'frock', at: [3, 1.4], what: ['frock'], mid: [0, 0], high: 0.76, sky: MINT },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 1324, height: 908 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
  await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
  await page.goto(`${BASE}?role=teacher&lesson=evs-nur-clothes&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForFunction(() => document.querySelector('[poshak]')?.components?.poshak?.allHere?.(), null, { timeout: 60000 }); await page.waitForTimeout(800);
  const go = async (step, t) => {
    for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
    await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; document.querySelector('[poshak]').components.poshak.last = null; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(400);
  };
  /** In the page: one picture of BIG x BIG points. */
  const shoot = ({ picture, BIG }) => {
    const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[poshak]').components.poshak, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3, K = 1.65, own = (n) => (n === 'ma' ? c.folk.ma.group : n === 'umbrella' ? c.cheez.of.umbrella : c.piece(n).mesh), keep = picture.what.map(own), hidden = [];
    const inside = (o, k) => { for (let q = o; q; q = q.parent) if (q === k) return true; return false; }; live.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible && !keep.some((k) => inside(o, k))) { o.visible = false; hidden.push(o); } });
    const n = picture.what[0], mid = new V(); if (n === 'ma') mid.copy(c.folk.ma.group.position); else { const h = c.hung[n]; mid.set(h[0], h[1], h[2]); } mid.x += picture.mid[0]; mid.y += picture.mid[1]; c.set.localToWorld(mid);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec2 p; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.5, length(p - vec2(-0.1, 0.25)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99; live.add(back);
    const high = picture.high * K, far = 4.2, cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.set(mid.x, mid.y - (picture.low ?? 0) * far, mid.z + far); cam.lookAt(mid); cam.updateMatrixWorld(true); const fog = live.fog; live.fog = null;
    const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(live, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); live.fog = fog; live.remove(back); hidden.forEach((o) => { o.visible = true; }); return url;
  };
  const parts = [], only = process.env.ONLY?.split(','); for (const [i, picture] of PICTURES.entries()) {
    if (only && !only.includes(picture.name)) continue; await go(...picture.at); const url = await page.evaluate(shoot, { picture, BIG }); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).png().toBuffer(), left: (i % ACROSS) * CELL, top: Math.floor(i / ACROSS) * CELL }); console.log(picture.name);
  }
  const size = { width: CELL * ACROSS, height: CELL * DOWN }, ground = only && fs.existsSync(OUT) ? sharp(await sharp(OUT).toBuffer()) : sharp({ create: { ...size, channels: 3, background: '#fff4da' } }); fs.writeFileSync(OUT, await ground.composite(parts).webp({ quality: 90 }).toBuffer()); console.log(OUT, `${Math.round(fs.statSync(OUT).size / 1024)} KB`);
} finally { await browser.close(); }
