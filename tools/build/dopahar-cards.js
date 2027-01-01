// The fourteen round pictures on the cards of "The Thirsty Crow"
// (app/src/builders/dopahar-khel.js), on one sheet of 6 x 3:
//   app/assets/textures/dopahar_cards.jpg
// They are photographs of the lesson's own things (the crow, the pot with its water, the pebbles) and of real
// models from the library (docs/CREDITS.md). The bread, the leaf and the rain cloud are modelled here.
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/dopahar-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/dopahar_cards.jpg', CELL = 320, BIG = 960;
const SKY = ['#fff3d6', '#f0c079'], BLUE = ['#e3f2fa', '#86b7d8'], DEEP = ['#7fb0d8', '#2f659a'], LEAF = ['#f4f7dc', '#b4cc82'], WARM = ['#ffe9cf', '#e79a62'];

/**
 * One picture each. `own`: what of the lesson is seen, before a plain ground: `crow` his pose, `pot` how high the water
 * stands (or -1: none), `heap` the pebbles; looked at from `eye` to `at` (both in the set), `high` metres high.
 * `model`: [file, turn, tip, roll, size, x, y]. `make`: modelled in `shoot`.
 */
const LEDGE = { x: 3.2, y: 0.625, z: -2.5, yaw: -1.15 };
const PICTURES = [
  { name: 'water', make: 'water', sky: ['#fff6de', '#f3c987'] },
  { name: 'bread', make: 'bread', sky: BLUE },
  { name: 'hat', model: ['realwoolcap', 2.74, 0.15, 0, 0.8, 0, 0], sky: SKY },
  { name: 'low', own: { pot: 0.2 }, eye: [2.3, 1.0, 1.2], at: [2.3, 0.57, -2.1], high: 1.12, sky: BLUE },
  { name: 'high', own: { pot: 0.795 }, eye: [2.3, 1.0, 1.2], at: [2.3, 0.57, -2.1], high: 1.12, sky: BLUE },
  { name: 'none', own: { pot: -1 }, eye: [2.3, 1.0, 1.2], at: [2.3, 0.57, -2.1], high: 1.12, sky: BLUE },
  { name: 'pebbles', own: { heap: true }, eye: [2.95, 1.05, 0.4], at: [2.95, 0.7, -2.4], high: 0.46, sky: SKY },
  { name: 'leaf', make: 'leaf', sky: SKY },
  { name: 'feather', model: ['realfeather', 0.2, 0.1, 0.6, 1.12, 0, 0], sky: DEEP },
  { name: 'rain', make: 'rain', sky: ['#a9c6dc', '#5d85a8'] },
  { name: 'tap', model: ['realtap', 0.6, 0.12, 0, 1.0, 0, 0], sky: SKY },
  { name: 'again', step: [7, 0.98], own: { crow: null, pot: 0.42, stones: true }, eye: [2.5, 1.35, 2.0], at: [2.74, 1.02, -2.25], high: 2.3, sky: SKY },
  { name: 'giveup', own: { crow: { ...LEDGE, yaw: 0.95, pitch: 0.34, nod: 0.95, neck: 0.3, turn: 0.25, lid: 0.18, worry: 1, blink: 0.35, up: -0.05, tail: { up: -0.25, fan: 0.1, side: 0 } } }, eye: [3.35, 1.3, 1.5], at: [3.26, 1.16, -2.5], high: 1.5, sky: ['#dfe6ee', '#8b9db4'] },
  { name: 'cry', own: { crow: { ...LEDGE, yaw: 0.6, pitch: -0.04, nod: -0.12, turn: -0.1, worry: 1, lid: 0.25, beak: 0.75, tongue: 0.2 }, tears: true }, eye: [3.45, 1.7, 0.6], at: [3.36, 1.62, -2.4], high: 0.86, sky: ['#cfe0f2', '#6f94bf'] },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=eng-lkg-story-thirsty-crow&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(3500);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(700);
};
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => new Promise((done) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[dopahar]').components.dopahar, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99;
  const take = (scene, cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const flat = document.createElement('canvas'), x = flat.getContext('2d'); flat.width = flat.height = BIG; x.fillRect(0, 0, BIG, BIG); x.drawImage(renderer.domElement, 0, 0); const url = flat.toDataURL('image/png'); /* on black: the soft edges of his feathers are see-through in the canvas and would come out white */ renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; };
  const camera = (from, at, high) => { const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  const beadStuff = () => new THREE.MeshStandardMaterial({ color: '#8fd3f4', emissive: '#2f8fc4', emissiveIntensity: 0.4, roughness: 0.08 });
  if (picture.own) {
    const { own } = picture, keep = [own.crow !== undefined && c.crow.group, own.pot !== undefined && c.pot.group, (own.heap || own.stones) && c.pot.stones].filter(Boolean), hidden = [], extra = []; live.traverse((o) => { if (o.isMesh && o.visible) { let q = o; while (q && !keep.includes(q)) q = q.parent; if (!q) { o.visible = false; hidden.push(o); } } });
    const was = { y: c.pot.y, on: c.pot.group.visible }, wet = [c.pot.top, c.pot.body]; if (own.pot !== undefined) { c.pot.group.visible = true; c.pot.level(Math.max(0.05, own.pot)); if (own.pot < 0) { c.pot.u.level.value = -1; c.pot.top.visible = false; } }
    const o = c.set.position; if (own.tears) { const h = c.crow.o.head, e = c.crow.eyeAt; for (const [dx, dy, dz, s] of [[0.04, -0.07, 0.05, 1.0], [0.06, -0.155, 0.055, 1.3], [0.07, -0.27, 0.05, 1.1]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.024 * s, 24, 18), beadStuff()); m.scale.y = 1.45; m.position.copy(h.localToWorld(new V(-(e[0] + dx), e[1] + dy, e[2] + dz))); live.add(m); extra.push(m); } }
    // A soft light from the front, so that no hard patch of sun lies on him.
    const sun = document.querySelector('#sun')?.getObject3D('light'), strong = sun?.intensity, warm = c.light.rim.intensity; if (sun) sun.intensity *= 0.22; c.light.rim.intensity *= 1.9;
    live.add(back); const cam = camera(new V(...picture.eye).add(o), new V(...picture.at).add(o), picture.high), url = take(live, cam); live.remove(back, ...extra); if (sun) sun.intensity = strong; c.light.rim.intensity = warm; for (const m of hidden) m.visible = true; c.pot.level(was.y); c.pot.top.visible = true; void wet; done(url); return;
  }
  const room = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.6), fill = new THREE.HemisphereLight('#e4ecff', '#c7a07c', 1.15), rim = new THREE.DirectionalLight('#ffe2b4', 1.5); key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim, back); room.environment = live.environment; room.environmentIntensity = 0.5; const cam = camera(new V(0, 0, 4), new V(0, 0, 0), 1.16);
  const some = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); }, paint = (w, h, of) => { const q = document.createElement('canvas'); q.width = w; q.height = h; of(q.getContext('2d'), w, h); const m = new THREE.CanvasTexture(q); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8; return m; };
  if (picture.make === 'water') {
    // A tall glass, and clear blue water in it with a bright top.
    const turned = (rows, m, order) => { const q = new THREE.Mesh(new THREE.LatheGeometry(rows.map(([x, y]) => new THREE.Vector2(x, y)), 72), m); q.renderOrder = order; return q; }, hold = new THREE.Group(); hold.add(turned([[0, -0.40], [0.196, -0.395], [0.205, -0.37], [0.262, 0.20]], new THREE.MeshStandardMaterial({ color: '#39b0e6', emissive: '#1c86c8', emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.86 }), 2), turned([[0, 0.20], [0.262, 0.20]], new THREE.MeshStandardMaterial({ color: '#a9e4fa', emissive: '#6cc6ec', emissiveIntensity: 0.35, roughness: 0.05, side: THREE.DoubleSide }), 3), turned([[0, -0.47], [0.215, -0.47], [0.226, -0.44], [0.296, 0.42], [0.288, 0.428], [0.279, 0.42]], new THREE.MeshPhysicalMaterial({ color: '#f2fbff', roughness: 0.03, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }), 4), turned([[0.279, 0.416], [0.288, 0.43], [0.297, 0.416]], new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfeaf5', emissiveIntensity: 0.5, side: THREE.DoubleSide }), 5));
    const shine = (x, w, a) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.66, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: a, depthTest: false })); q.position.set(x, -0.01, 0.3); q.rotation.z = -0.075 * Math.sign(-x) * -1; q.renderOrder = 6; return q; }; hold.add(shine(-0.165, 0.035, 0.6), shine(-0.115, 0.014, 0.4)); for (const [x, y, r] of [[0.06, -0.12, 0.014], [0.1, 0.02, 0.018], [-0.02, -0.25, 0.012], [0.03, 0.1, 0.012]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: '#e6f8ff', transparent: true, opacity: 0.75, depthTest: false })); b.position.set(x, y, 0.2); b.renderOrder = 6; hold.add(b); }
    hold.rotation.x = 0.24; hold.scale.setScalar(1.02); room.add(hold); done(take(room, cam)); return;
  }
  if (picture.make === 'bread') {
    // A pile of four round breads fresh from the fire, with brown spots where they rose.
    for (let n = 0; n < 4; n += 1) {
      const map = paint(1024, 1024, (x) => { x.fillStyle = '#efcf97'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 2600; i += 1) { x.fillStyle = `rgba(${190 + 50 * some(i, 1)}, ${140 + 50 * some(i, 2)}, ${80 + 40 * some(i, 3)}, 0.10)`; x.beginPath(); x.arc(1024 * some(i, 4), 1024 * some(i, 5), 4 + 26 * some(i, 6), 0, 7); x.fill(); } for (let i = 0; i < 46; i += 1) { const a = some(i + n * 60, 7) * 6.283, r = 440 * Math.sqrt(some(i + n * 60, 8)), cx = 512 + r * Math.cos(a), cy = 512 + r * Math.sin(a), s = 12 + 46 * some(i + n * 60, 9) ** 2; for (let k = 0; k < 26; k += 1) { x.fillStyle = `rgba(${112 + 30 * some(k, i)}, ${62 + 20 * some(k, i)}, 24, ${0.05 + 0.07 * some(k, i + 3)})`; x.beginPath(); x.ellipse(cx + (some(k + i * 30, 11) - 0.5) * s, cy + (some(k + i * 30, 12) - 0.5) * s, s * (0.3 + 0.6 * some(k, 13)), s * (0.25 + 0.5 * some(k, 14)), some(k, 15) * 3, 0, 7); x.fill(); } } });
      const g = new THREE.CircleGeometry(0.46, 96), ring = new THREE.PlaneGeometry(1, 1, 120, 40), p = ring.getAttribute('position'), t = ring.getAttribute('uv'); g.dispose(); for (let i = 0; i < p.count; i += 1) { const u = t.getX(i) * Math.PI * 2, v = t.getY(i), r = 0.47 * v * (1 + 0.012 * Math.sin(u * 3 + n) + 0.008 * Math.sin(u * 7 + n * 2)), y = 0.032 * Math.sqrt(Math.max(0, 1 - v ** 8)) + 0.014 * Math.sin(r * 14 * Math.cos(u) + n * 2) * Math.sin(r * 11 * Math.sin(u) + n) * (1 - v * 0.4) + (v > 0.9 ? -0.05 * ((v - 0.9) / 0.1) ** 2 : 0); p.setXYZ(i, r * Math.cos(u), y, r * Math.sin(u)); t.setXY(i, 0.5 + (r / 1.0) * Math.cos(u), 0.5 + r * Math.sin(u)); } ring.computeVertexNormals();
      const m = new THREE.Mesh(ring, new THREE.MeshStandardMaterial({ map, roughness: 0.85, side: THREE.DoubleSide })); m.position.set(0.02 * Math.sin(n * 2), -0.16 + n * 0.055, 0.02 * Math.cos(n * 3)); m.rotation.y = n * 1.3; const hold = new THREE.Group(); hold.add(m); hold.rotation.x = 0.72; room.add(hold);
    } done(take(room, cam)); return;
  }
  if (picture.make === 'leaf') {
    const map = paint(1024, 1024, (x) => { x.fillStyle = '#5fa22f'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 1800; i += 1) { x.fillStyle = `rgba(${70 + 60 * some(i, 1)}, ${140 + 50 * some(i, 2)}, 40, 0.08)`; x.beginPath(); x.arc(1024 * some(i, 4), 1024 * some(i, 5), 6 + 40 * some(i, 6), 0, 7); x.fill(); } x.lineCap = 'round'; x.strokeStyle = '#cfe39a'; x.lineWidth = 20; x.beginPath(); x.moveTo(0, 512); x.lineTo(1024, 512); x.stroke(); for (let i = 0; i < 13; i += 1) for (const s of [-1, 1]) { x.lineWidth = 7; x.strokeStyle = 'rgba(200, 224, 140, 0.8)'; x.beginPath(); x.moveTo(40 + i * 72, 512); x.quadraticCurveTo(120 + i * 74, 512 + s * 170, 230 + i * 72, 512 + s * 470); x.stroke(); } });
    const g = new THREE.PlaneGeometry(1, 1, 80, 40), p = g.getAttribute('position'), t = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) { const u = t.getX(i), v = t.getY(i) - 0.5, w = 0.5 * Math.sin(Math.PI * Math.min(1, 0.03 + u * 0.97)) ** 0.72 * (1.18 - 0.5 * u); p.setXYZ(i, (u - 0.5) * 1.0, v * w * 1.0 + 0.05 * Math.sin(u * 3.1), 0.16 * Math.abs(v) + 0.07 * Math.sin(u * 3.1) + 0.012 * Math.sin(u * 40) * Math.abs(v)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughness: 0.5, side: THREE.DoubleSide })), stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.2, 12), new THREE.MeshStandardMaterial({ color: '#a9c46a' })), hold = new THREE.Group(); stalk.rotation.z = Math.PI / 2; stalk.position.set(-0.58, 0.0, 0.0); hold.add(m, stalk); hold.rotation.set(-0.25, 0.1, 0.72); hold.position.set(0.02, 0.02, 0); room.add(hold); done(take(room, cam)); return;
  }
  if (picture.make === 'rain') {
    // A heaped cloud, and big drops under it.
    const white = new THREE.MeshStandardMaterial({ color: '#f7fafc', roughness: 1 }); for (const [x, y, z, r] of [[-0.27, 0.17, 0, 0.15], [-0.1, 0.27, 0.02, 0.19], [0.12, 0.25, 0, 0.17], [0.29, 0.16, 0.02, 0.135], [-0.12, 0.13, 0.12, 0.15], [0.1, 0.12, 0.13, 0.15], [0.2, 0.13, 0.05, 0.13], [-0.36, 0.11, 0.02, 0.09], [0.39, 0.1, 0, 0.08]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 36), white); m.position.set(x, y, z); room.add(m); }
    const turned = new THREE.LatheGeometry([[0, -0.05], [0.026, -0.042], [0.036, -0.02], [0.031, 0.006], [0.016, 0.042], [0.004, 0.075], [0, 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 24); for (const [x, y] of [[-0.3, -0.12], [-0.1, -0.09], [0.1, -0.13], [0.3, -0.08], [-0.2, -0.3], [0.0, -0.28], [0.2, -0.31], [-0.09, -0.46], [0.1, -0.45]]) { const m = new THREE.Mesh(turned, beadStuff()); m.position.set(x, y, 0.1); room.add(m); } done(take(room, cam)); return;
  }
  const [file, turn, tip, roll, size, x, y] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
  loader.load(`assets/models/${file}.glb`, ({ scene }) => {
    scene.updateMatrixWorld(true); const g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); const turned = new THREE.Group(); turned.add(scene); turned.scale.setScalar(size / Math.max(long.x, long.y, long.z)); turned.rotation.y = turn; g.add(turned); g.rotation.set(tip, 0, roll); g.position.set(x, y, 0); room.add(g);
    scene.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) { if (k.metalness !== undefined && file !== 'realtap') k.metalness = 0; k.envMapIntensity = 0.8; } } }); setTimeout(() => done(take(room, cam)), 350);
  }, undefined, (e) => { console.error(String(e)); done(null); });
});
const parts = [], only = process.env.ONLY?.split(',');
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; await page.evaluate((pose) => { document.querySelector('[dopahar]').components.dopahar.crowPose = pose; }, picture.own?.crow ?? null); if (picture.own) await go(...(picture.step ?? [6, 9])); else await page.waitForTimeout(300);
  const url = await page.evaluate(shoot, { picture, BIG }); if (!url) throw new Error(`no picture of ${picture.name}`); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % 6) * CELL, top: Math.floor(i / 6) * CELL }); console.log(picture.name);
}
await browser.close(); await sharp({ create: { width: CELL * 6, height: CELL * 3, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 88 }).toFile(OUT); console.log(OUT);
