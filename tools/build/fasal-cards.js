// The fourteen round pictures on the cards of "The Little Red Hen" (app/src/builders/fasal-khel.js),
// on one sheet of 6 x 3:   app/assets/textures/fasal_cards.jpg
// Most are photographs of the lesson itself; stones, leaves, flour and grains are modelled here. Milk
// and sand are taken from the cards of the pond (textures/jalrani_cards.jpg, tools/build/jalrani-cards.js).
// The app must be running, and Google Chrome is needed:
//   PORT=5453 node tools/serve.js      and then
//   BASE=http://localhost:5453/app/ node tools/build/fasal-cards.js      (ONLY=wheat,help for some of them)
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5453/app/', OUT = process.env.OUT ?? 'app/assets/textures/fasal_cards.jpg', POND = 'app/assets/textures/jalrani_cards.jpg', CELL = 320, BIG = 960;
const LEAF = ['#eef4d6', '#a9c878'], CLAY = ['#fbe9cf', '#dd9f6a'], BLUE = ['#e2f1f8', '#84b4d4'];
/** One picture each. `yard`: [step, second], `eye` and `at` in the yard, `high` metres of it, `not`: who is not there. */
const PICTURES = [
  { name: 'wheat', yard: [6, 9], eye: [-0.2, 1.3, 0.1], at: [0.05, 1.22, -2.9], high: 0.62, not: ['hen', 'hoe', 'cat', 'dog', 'duck'] },
  { name: 'stones', make: 'stones', sky: BLUE },
  { name: 'leaves', make: 'leaves', sky: ['#fdf0d4', '#e8bd80'] },
  { name: 'water', make: 'water', sky: ['#fbe3b4', '#d98a4e'] },
  { name: 'milk', pond: 4 },
  { name: 'sand', pond: 5 },
  { name: 'flour', make: 'flour', sky: ['#c98a5a', '#7c4526'] },
  { name: 'grains', make: 'grains', sky: LEAF },
  { name: 'shared', yard: [11, 11.5], probe: 'shared', eye: [0.3, 1.5, 0.5], at: [0.36, 0.86, -2.1], high: 3.0 },
  { name: 'hid', yard: [9, 13.4], probe: 'hid', eye: [0.0, 1.0, 0.2], at: [-1.3, 0.76, -2.36], high: 1.95, not: ['cat', 'dog', 'duck'] },
  { name: 'alone', yard: [12, 2.6], probe: 'alone', eye: [-0.5, 1.1, 0.4], at: [-0.98, 0.68, -2.1], high: 1.8, not: ['cat', 'dog', 'duck'] },
  { name: 'help', yard: [12, 7.6], eye: [1.2, 1.1, 0.6], at: [1.36, 0.5, -2.35], high: 1.85, not: ['hen', 'duck'] },
  { name: 'sleep', yard: [4, 6], eye: [1.6, 1.3, -0.6], at: [1.86, 0.2, -3.1], high: 1.42, not: ['duck', 'hen'] },
  { name: 'away', yard: [10, 10.4], probe: 'away', eye: [1.0, 1.0, 0.9], at: [1.52, 0.42, -2.4], high: 1.5, not: ['hen', 'cat', 'duck'] },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=eng-lkg-story-red-hen&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(700);
};
/** In the page: what this picture changes. */
const probe = (how) => page.evaluate((how) => {
  const c = document.querySelector('[fasal]').components.fasal; c.probe = {}; if (!how) return; const s = c.s;
  const whole = ([x, y, z]) => [0, 1, 2, 3].map((i) => ({ at: [x, y, z], turn: 0.5 + i * Math.PI / 2, size: 1, tip: 0 }));
  // She has put it behind her and looks as if nothing were; or she eats all of it herself.
  if (how === 'hid') c.probe = { hen: { up: -0.05, pitch: -0.12, turn: 0.75, eyeX: -0.75, eyeY: 0.1, nod: -0.1, glad: 0, tilt: 0.2, beak: 0, L: { ...s.hen.R, open: 0 }, R: { ...s.hen.R, open: 0 } }, props: { ...s.props, scent: [0, -0.4], parts: whole([s.hen.x - 0.46, s.hen.y + 0.01, s.hen.z - 0.02]) } };
  if (how === 'alone') c.probe = { props: { ...s.props, table: 0, lamp: 0, plates: s.props.plates.map((q) => ({ ...q, size: 0 })), parts: whole([-0.74, s.hen.y + 0.01, -1.92]) } };
  if (how === 'shared') c.probe = { hen: { x: s.hen.x + 0.3 }, cat: { x: s.cat.x - 0.2 }, dog: { x: s.dog.x - 0.34 }, props: { ...s.props, plates: s.props.plates.map((q, n) => ({ ...q, at: [q.at[0] - [0, 0.2, 0.34, 0][n], q.at[1], q.at[2]] })), parts: s.props.parts.map((q) => ({ ...q, at: [q.at[0] - (q.at[0] > 1.2 ? 0.34 : q.at[0] > 0.5 ? 0.2 : 0), q.at[1], q.at[2]] })) } };
  if (how === 'away') c.probe = { dog: { yaw: 2.25, turn: 0.1, x: 1.5, z: -2.4 } };
}, how);
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[fasal]').components.fasal, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3;
  const take = (scene, cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; };
  const camera = (from, at, high) => { const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 90); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  if (picture.yard) {
    const hidden = [], hide = (o) => { if (o?.visible) { o.visible = false; hidden.push(o); } }, o = c.set.position; for (const n of picture.not ?? []) hide(n === 'hoe' ? c.hoe : c[n].group); hide(c.game.root); hide(c.words.group ?? c.words.root); live.traverse((m) => { if (m.isMesh && m.renderOrder >= 7) hide(m); });
    const move = ([x, y, z]) => new V(x + o.x, y + o.y, z + o.z), url = take(live, camera(move(picture.eye), move(picture.at), picture.high)); hidden.forEach((q) => { q.visible = true; }); return url;
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99;
  const room = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.6), fill = new THREE.HemisphereLight('#e4ecff', '#c7a07c', 1.0), rim = new THREE.DirectionalLight('#ffe2b4', 1.4); key.position.set(-2.4, 3.4, 3); rim.position.set(3, 2, -2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1 }); key.shadow.normalBias = 0.01; key.shadow.radius = 5; room.add(key, fill, rim, back); room.environment = live.environment; room.environmentIntensity = 0.45;
  const some = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, cam = camera(new V(0, 1.7, 3.2), new V(0, 0, 0), 1.2), add = (g, m, set) => { const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; set?.(mesh); room.add(mesh); return mesh; }, noise = (x, y, z, f, s) => Math.sin(x * f + s) * Math.sin(y * f * 1.3 + s * 2) * Math.sin(z * f * 0.9 + s * 3);
  const floor = add(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.32 })); floor.position.y = -0.3;
  if (picture.make === 'stones') for (const [n, x, y, z, r, hue] of [[0, -0.2, -0.13, 0.02, 0.21, '#9a958c'], [1, 0.2, -0.15, 0.07, 0.19, '#b5a896'], [2, 0.03, -0.18, 0.32, 0.14, '#7f8488'], [3, 0.0, 0.1, -0.02, 0.17, '#a89f94'], [4, -0.36, -0.22, 0.27, 0.1, '#c0b4a2'], [5, 0.38, -0.22, 0.3, 0.1, '#8d8780']]) { const g = new THREE.IcosahedronGeometry(1, 24), p = g.getAttribute('position'), paint = new Float32Array(p.count * 3), c0 = new THREE.Color(hue); for (let i = 0; i < p.count; i += 1) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), k = 1 + 0.12 * noise(a, b, d, 2.3, n) + 0.035 * noise(a, b, d, 7, n) + 0.008 * noise(a, b, d, 31, n), v = 0.5 + 0.2 * noise(a, b, d, 5, n + 4) + 0.22 * (some(i, n) - 0.5); p.setXYZ(i, a * k * 1.12, b * k * 0.78, d * k); paint.set([c0.r * v, c0.g * v, c0.b * v], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(paint, 3)); g.computeVertexNormals(); add(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), (m) => { m.position.set(x, y, z); m.scale.setScalar(r); m.rotation.set(some(n, 5) * 0.4, some(n, 6) * 6, 0.2 * (some(n, 7) - 0.5)); }); }
  if (picture.make === 'leaves') for (let n = 0; n < 6; n += 1) { const g = new THREE.PlaneGeometry(1, 1, 60, 24), p = g.getAttribute('position'), paint = new Float32Array(p.count * 3), c0 = new THREE.Color(['#4f8a2c', '#6fa83a', '#3f7a2a', '#86b548', '#5c9632', '#79a83c'][n]); for (let i = 0; i < p.count; i += 1) { const u = p.getX(i) + 0.5, v = p.getY(i) * 2, w = 0.21 * Math.sin(Math.PI * u ** 0.8) ** 0.8 * (1 - 0.3 * u) + 0.002, vein = Math.abs(((u * 11 - Math.abs(v) * 2.4) % 1 + 1) % 1 - 0.5), k = 0.86 + 0.28 * Math.min(1, vein * 4) * 0.5 + (Math.abs(v) < 0.09 ? 0.4 : 0) - 0.25; p.setXYZ(i, u * 0.72, 0.05 * Math.sin(u * 3) + 0.05 * Math.abs(v) - 0.06 * u * u, v * w); paint.set([c0.r * k, c0.g * k, c0.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(paint, 3)); g.computeVertexNormals(); add(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide, clearcoat: 0.25 }), (m) => { const a = [0.35, 1.35, 2.5, 3.5, 4.5, 5.5][n]; m.rotation.set(0, a, 0.22 + 0.1 * (n % 2), 'YXZ'); m.position.set(-0.02 + 0.05 * Math.cos(a), -0.2 + 0.02 * n, 0.03 * Math.sin(a)); m.scale.setScalar(0.86); }); }
  if (picture.make === 'water') {
    // A clear glass, three quarters full.
    floor.position.y = -0.42; const glass = (line, how, order) => add(new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a, b)), 96), new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, roughness: 0.06, side: THREE.DoubleSide, ...how }), (m) => { m.renderOrder = order; m.castShadow = false; m.position.y = -0.42; });
    glass([[0, 0.05], [0.2, 0.05], [0.215, 0.07], [0.262, 0.62]], { color: '#0f62b8', opacity: 0.8 }, 1); glass([[0.0, 0.62], [0.262, 0.62]], { color: '#5cb4ec', opacity: 0.95 }, 2); glass([[0, 0.0], [0.225, 0.0], [0.235, 0.02], [0.285, 0.84], [0.275, 0.845], [0.266, 0.84], [0.218, 0.05]], { color: '#ffffff', opacity: 0.28 }, 3);
    for (const [x, y, z, r] of [[-0.09, 0.2, 0.16, 0.014], [0.05, 0.34, 0.2, 0.011], [0.12, 0.16, 0.15, 0.012], [-0.03, 0.5, 0.21, 0.01], [-0.14, 0.42, 0.17, 0.009]]) add(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: '#e6f8ff', transparent: true, opacity: 0.8 }), (m) => { m.position.set(x, y - 0.42, z); m.renderOrder = 4; m.castShadow = false; });
    add(new THREE.PlaneGeometry(0.035, 0.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }), (m) => { m.position.set(-0.15, -0.02, 0.22); m.rotation.z = 0.05; m.renderOrder = 5; m.castShadow = false; });
  }
  if (picture.make === 'flour' || picture.make === 'grains') {
    const line = [[0.16, -0.3], [0.2, -0.29], [0.36, -0.14], [0.45, 0.0], [0.47, 0.03], [0.44, 0.03], [0.4, -0.02], [0.3, -0.1], [0.0, -0.14]].map(([a, b]) => new THREE.Vector2(a, b)); add(new THREE.LatheGeometry(new THREE.SplineCurve(line).getPoints(70), 90), new THREE.MeshStandardMaterial({ color: '#a8522a', roughness: 0.75, side: THREE.DoubleSide }));
    const flour = picture.make === 'flour', high = (r, a) => (flour ? 0.4 * Math.max(0, 1 - (r / 0.42) ** 1.35) + 0.02 * noise(r * Math.cos(a), 0.4, r * Math.sin(a), 17, 1) : 0.2 * Math.max(0, 1 - (r / 0.42) ** 2)) - 0.03;
    const g = new THREE.CircleGeometry(0.42, 120).rotateX(-Math.PI / 2), d = new THREE.RingGeometry(0.0005, 0.42, 160, 90).rotateX(-Math.PI / 2), p = d.getAttribute('position'); g.dispose(); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), z = p.getZ(i); p.setY(i, high(Math.hypot(x, z), Math.atan2(z, x)) + (flour ? 0.006 * (some(i, 1) - 0.5) : -0.03)); } d.computeVertexNormals(); add(d, new THREE.MeshStandardMaterial({ color: flour ? '#fbf4e6' : '#8a5a20', roughness: 1 }));
    if (!flour) { const N = 1100, grain = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.5 }), N), o = new THREE.Object3D(), hue = new THREE.Color(); for (let i = 0; i < N; i += 1) { const r = 0.41 * Math.sqrt((i + 0.5) / N), a = i * 2.399963; o.position.set(r * Math.cos(a), high(r, a) + 0.012 * some(i, 2), r * Math.sin(a)); o.rotation.set(0.7 * (some(i, 3) - 0.5), some(i, 4) * 6.3, 0.7 * (some(i, 5) - 0.5)); o.scale.set(0.031, 0.014, 0.016).multiplyScalar(0.9 + 0.25 * some(i, 6)); o.updateMatrix(); grain.setMatrixAt(i, o.matrix); grain.setColorAt(i, hue.set(['#b06a18', '#96560f', '#c98a2c', '#844a10'][i % 4])); } grain.castShadow = grain.receiveShadow = true; room.add(grain); }
  }
  return take(room, cam);
};
const only = process.env.ONLY?.split(','), parts = only && existsSync(OUT) ? [{ input: await sharp(OUT).toBuffer(), left: 0, top: 0 }] : [];
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; const place = { left: (i % 6) * CELL, top: Math.floor(i / 6) * CELL };
  if (picture.pond !== undefined) { parts.push({ input: await sharp(POND).extract({ left: (picture.pond % 6) * CELL, top: Math.floor(picture.pond / 6) * CELL, width: CELL, height: CELL }).toBuffer(), ...place }); continue; }
  if (picture.yard) { await probe(null); await go(...picture.yard); if (picture.probe) { await probe(picture.probe); await page.waitForTimeout(400); } }
  const url = await page.evaluate(shoot, { picture, BIG }); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), ...place }); console.log(picture.name);
}
await browser.close(); const all = await sharp({ create: { width: CELL * 6, height: CELL * 3, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 90 }).toBuffer(); await sharp(all).toFile(OUT); console.log(OUT);
