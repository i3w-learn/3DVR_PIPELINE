// The eighteen round pictures on the cards of "Light the stars" in "चंदा मामा दूर के"
// (app/src/builders/angna-khel.js), on one sheet of 6 x 3:
//   app/assets/textures/angna_cards.jpg
// They are photographs of the lesson's own things (the moon, the puas, the cup, Munna's own face, the
// new cups, milk and cream) and of real models from the library (docs/CREDITS.md). The rain is modelled here.
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/angna-cards.js      (ONLY=moon,puas OUT=… : a trial)
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/angna_cards.jpg', CELL = 320, BIG = 960;
const NIGHT = ['#5b78c4', '#1a2a63'], BLUE = ['#dff0f8', '#7fb2d4'], WATER = ['#7fd0e0', '#1d6f98'], LEAF = ['#e9f3cf', '#9dbf6a'], WARM = ['#fdf1d6', '#eab877'], ROSE = ['#fbe3dc', '#d98f86'], GREY = ['#9fb4c9', '#4d6480'];

/**
 * One picture each. `play`: [step, second, what is seen, what is looked at, how many metres high, from where]; the things and
 * the places are read in the page, `c` being the lesson: the camera stands where the child sits, moved by the last three
 * numbers. `model`: [file, turn, tip, roll, size, x, y]. `cups`: how many of the new cups. `glow`: how much lighter the lamps are.
 */
const PICTURES = [
  { name: 'moon', play: [2, 14, '[c.mama.turn]', 'c.mama.ball', 1.02, [0, 0, 0]], sky: NIGHT, glow: 1.25 },
  { name: 'bus', model: ['realbus', 0.75, 0.16, 0, 1.12, 0, -0.02], sky: BLUE },
  { name: 'cow', model: ['realcalf', 0.9, 0.08, 0, 1.08, 0, -0.02], sky: LEAF },
  { name: 'puas', play: [4, 6.5, '[c.kitchen.thali, c.kitchen.puas]', 'c.kitchen.thali', 0.62, [0, 1.1, -0.4]], sky: ROSE, glow: 1.7 },
  { name: 'fish', model: ['realclownfish', 1.2, 0.05, 0.05, 1.05, 0, 0], sky: WATER },
  { name: 'stones', model: ['realrocks', 0.4, 0.3, 0, 1.9, -0.43, 0.15], light: 0.8, sky: LEAF },
  { name: 'cup', play: [12, 'cup', '[c.kitchen.cup]', 'c.kitchen.cup', 0.27, [0, 0.55, 0]], sky: BLUE, glow: 1.7 },
  { name: 'bucket', model: ['realbucket', 0.4, 0.2, 0, 0.98, 0, -0.02], sky: WARM },
  { name: 'shoe', model: ['realshoes', 0.7, 0.45, 0, 0.98, 0, 0], sky: BLUE },
  { name: 'upset', play: [7, 18.6, '[c.kids.both[0].group]', 'c.kids.both[0].skull', 0.8, [0, 0.1, 0], -0.08], sky: ['#cfd8ea', '#7f93bd'], glow: 1.35 },
  { name: 'happy', play: [10, 'laugh', '[c.kids.both[0].group]', 'c.kids.both[0].skull', 0.8, [0, 0.1, 0], -0.08], sky: WARM, glow: 1.35 },
  { name: 'sleepy', play: [13, 'yawn', '[c.kids.both[0].group]', 'c.kids.both[0].skull', 0.72, [0, 0.1, 0], -0.06], sky: NIGHT, glow: 1.3 },
  { name: 'three', cups: 3, sky: LEAF }, { name: 'one', cups: 1, sky: LEAF }, { name: 'five', cups: 5, sky: LEAF },
  { name: 'milk', cups: 1, milk: true, sky: ROSE },
  { name: 'tea', model: ['realteacup', 0.5, 0.35, 0, 1.0, 0, -0.02], light: 0.8, sky: WARM },
  { name: 'rain', rain: true, sky: GREY },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=hin-nur-kavita-chanda&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(500);
};
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => new Promise((done) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[angna]').components.angna, el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99;
  const take = (scene, cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; };
  const camera = (from, at, high) => { const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  if (picture.play) {
    const [, , what, aim, high, from, down = 0] = picture.play, read = (code) => new Function('c', `return ${code}`)(c), keep = new Set(read(what)), hidden = [], hide = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } }, holds = (o) => { let yes = false; o.traverse((q) => { if (keep.has(q)) yes = true; }); return yes; };
    const sift = (o) => { for (const q of o.children) { if (q.isLight || keep.has(q)) continue; if (holds(q)) sift(q); else { let lamp = false; q.traverse((x) => { if (x.isLight) lamp = true; }); if (!lamp) hide(q); else sift(q); } } }; sift(live);
    const box = new THREE.Box3().setFromObject(read(aim)), at = box.getCenter(new V()); at.y += down; const eye = new V(0, 1.26, 0.22).add(new V(...from)), lights = []; live.traverse((o) => { if (o.isLight) { lights.push([o, o.intensity]); o.intensity *= picture.glow ?? 1; } });
    live.add(back); const fog = live.fog; live.fog = null; const url = take(live, camera(eye, at, high)); live.fog = fog; live.remove(back); lights.forEach(([o, v]) => { o.intensity = v; }); hidden.forEach((o) => { o.visible = true; }); done(url); return;
  }
  const room = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.6), fill = new THREE.HemisphereLight('#e4ecff', '#c7a07c', 1.15), rim = new THREE.DirectionalLight('#ffe2b4', 1.5); key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim, back); room.environment = live.environment; room.environmentIntensity = 0.5; for (const l of [key, fill, rim]) l.intensity *= picture.light ?? 1; const cam = camera(new V(0, 0, 4), new V(0, 0, 0), 1.16);
  if (picture.cups) {
    // The lesson's own new cups, in a row, or two and three; with milk, one near by.
    const spots = { 1: [[0, -0.04, 0, 0.62]], 3: [[-0.35, -0.02, 0, 0.33], [0, -0.02, 0, 0.33], [0.35, -0.02, 0, 0.33]], 5: [[-0.18, 0.17, -0.2, 0.34], [0.18, 0.17, -0.2, 0.34], [-0.34, -0.17, 0.1, 0.34], [0, -0.17, 0.1, 0.34], [0.34, -0.17, 0.1, 0.34]] }[picture.cups];
    spots.forEach(([x, y, z, size], i) => { const cup = c.cups.cups[picture.cups === 1 ? 1 : i % 3], g = new THREE.Group(), m = new THREE.Mesh(cup.geometry, cup.material), box = new THREE.Box3().setFromBufferAttribute(cup.geometry.getAttribute('position')), mid = box.getCenter(new V()), wide = box.getSize(new V()).x; m.position.copy(mid).negate(); g.add(m); if (picture.milk) { const milk = new THREE.Mesh(c.cups.milk.geometry, c.cups.milk.material); milk.position.copy(mid).negate(); milk.position.y += 0.093; g.add(milk); } g.scale.setScalar(size / wide); g.position.set(x, y, z); g.rotation.x = picture.milk ? 0.72 : 0.34; room.add(g); }); done(take(room, cam)); return;
  }
  if (picture.rain) {
    // One soft cloud of many small ones, and fat drops.
    const some = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }, grey = new THREE.MeshStandardMaterial({ color: '#eef3fb', roughness: 1 }), drop = new THREE.MeshPhysicalMaterial({ color: '#58b4f2', roughness: 0.12, clearcoat: 1, emissive: '#1c62a8', emissiveIntensity: 0.35 });
    for (const [x, y, r] of [[-0.27, 0.17, 0.13], [-0.1, 0.25, 0.18], [0.1, 0.27, 0.16], [0.27, 0.18, 0.13], [0, 0.15, 0.15], [-0.17, 0.14, 0.12], [0.16, 0.14, 0.13]]) { const g = new THREE.SphereGeometry(r, 48, 36), p = g.getAttribute('position'), v = new V(); for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); const k = 1 + 0.035 * Math.sin(v.x * 41 + x * 9) * Math.sin(v.y * 37) * Math.cos(v.z * 39); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } g.computeVertexNormals(); const m = new THREE.Mesh(g, grey); m.position.set(x, y, 0.04 * some(x * 50)); room.add(m); }
    const line = []; for (let i = 0; i <= 20; i += 1) { const a = i / 20; line.push(new THREE.Vector2(Math.max(0.0002, 0.032 * Math.sin(Math.PI * a) ** 0.9 * (1 - 0.72 * a)) * 1.35, a * 0.13)); } const shape = new THREE.LatheGeometry(line, 24); for (const [x, y, s] of [[-0.29, -0.13, 1], [-0.15, -0.28, 1.15], [-0.02, -0.12, 1], [0.12, -0.3, 1.1], [0.26, -0.14, 1.05], [-0.27, -0.4, 0.95], [-0.01, -0.46, 1], [0.27, -0.42, 0.95]]) { const m = new THREE.Mesh(shape, drop); m.position.set(x, y, 0.05); m.rotation.z = -0.1; m.scale.setScalar(s); room.add(m); }
    done(take(room, cam)); return;
  }
  const [file, turn, tip, roll, size, x, y] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
  loader.load(`assets/models/${file}.glb`, ({ scene, animations }) => {
    const clip = animations[0]; if (clip) { const m = new THREE.AnimationMixer(scene); m.clipAction(clip).play(); m.setTime(clip.duration * 0.3); } scene.updateMatrixWorld(true); const g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); const turned = new THREE.Group(); turned.add(scene); turned.scale.setScalar(size / Math.max(long.x, long.y, long.z)); turned.rotation.y = turn; g.add(turned); g.rotation.set(tip, 0, roll); g.position.set(x, y, 0); room.add(g);
    scene.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) { if (k.metalness !== undefined) k.metalness = 0; k.envMapIntensity = 0.6; } } }); setTimeout(() => done(take(room, cam)), 350);
  }, undefined, (e) => { console.error(String(e)); done(null); });
});
const plan = JSON.parse(await page.evaluate(() => document.querySelector('[angna]').components.angna.data.plan)), S = plan.steps, bar = (s, n) => s.first + n * s.bar, when = { cup: S[11].lines[3].words[3][0] + 1.0, laugh: bar(S[9], 7.6) + 0.55, yawn: S[12].at.bye.en + 7.9 + 1.2 }, parts = [], only = process.env.ONLY?.split(',');
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; if (picture.play) await go(picture.play[0], when[picture.play[1]] ?? picture.play[1]);
  const url = await page.evaluate(shoot, { picture, BIG }); if (!url) throw new Error(`no picture of ${picture.name}`); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % 6) * CELL, top: Math.floor(i / 6) * CELL }); console.log(picture.name);
}
await browser.close(); await sharp({ create: { width: CELL * 6, height: CELL * 3, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 88 }).toFile(OUT); console.log(OUT);
