// The eighteen round pictures on the cards of the lamp game in "Humpty Dumpty"
// (app/src/builders/kila-khel.js), on one sheet of 6 x 3:
//   app/assets/textures/kila_cards.jpg
// They are photographs of the lesson's own things (the wall, Humpty falling, a horse, the king's men, the
// hug) and of real models from the library (docs/CREDITS.md). The snail is modelled here.
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/kila-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/kila_cards.jpg', CELL = 320, BIG = 960;
const SKY = ['#fdf1d6', '#eab877'], BLUE = ['#dff0f8', '#7fb2d4'], WATER = ['#7fd0e0', '#1d6f98'], LEAF = ['#e9f3cf', '#9dbf6a'];

/** One picture each. `play`: [step, second, what of the lesson is seen, look from, look at, how many metres high]; `model`: [file, turn, tip, roll, size, x, y, second of its first movement]. */
const PICTURES = [
  { name: 'wall', play: [2, 0.2, ['wall'], [1.1, 1.75, 3.2], [-0.16, 0.72, -1.7], 1.5], sky: BLUE },
  { name: 'tree', model: ['realtree', 0.4, 0, 0, 1.0, 0, -0.02], sky: BLUE },
  { name: 'boat', model: ['realboat', 0.9, 0.42, 0, 1.12, 0, -0.03], sky: WATER },
  { name: 'fall', play: [3, 'fall', ['egg'], [0.6, 1.5, 3.4], null, 1.24], sky: BLUE },
  { name: 'fly', model: ['realparrot', 0.9, 0.1, 0, 1.0, 0, 0], sky: BLUE },
  { name: 'swim', model: ['realturtle', 0.8, 0.55, 0.16, 1.05, 0, 0], sky: WATER },
  { name: 'horses', play: [4, 7.5, ['horse'], null, 'horse', 1.16], sky: SKY },
  { name: 'ducks', model: ['realduck', 0.85, 0.08, 0, 0.98, 0, -0.03], sky: LEAF },
  { name: 'snails', snail: true, light: 0.55, sky: LEAF },
  { name: 'men', play: [5, 8.4, ['men'], null, 'men', 1.2], sky: SKY },
  { name: 'fish', model: ['realclownfish', 1.2, 0.05, 0.05, 1.05, 0, 0], sky: WATER },
  { name: 'penguins', model: ['realpenguin', 0.5, 0.05, 0, 1.0, 0, -0.02], sky: ['#eef7fc', '#9cc3dc'] },
  { name: 'egg', model: ['realegg', 0.2, 0.05, 0.16, 0.86, 0, -0.01], light: 0.72, sky: ['#c9d9e8', '#6d8fb0'] },
  { name: 'ball', model: ['realredball', 0.5, 0.2, 0.3, 0.78, 0, 0], light: 0.5, sky: LEAF },
  { name: 'pot', model: ['realclaypot', 0.3, 0.22, 0, 0.92, 0, -0.02], light: 0.7, sky: SKY },
  { name: 'hug', play: [8, 'hug', ['egg', 'kids'], [0.93, 1.4, 3], [0.93, 1.13, -1.86], 1.12], sky: SKY },
  { name: 'shoe', model: ['realshoes', 0.7, 0.45, 0, 0.98, 0, 0], sky: BLUE },
  { name: 'spoon', model: ['realspoon', 0, 1.25, 0.7, 1.08, 0, 0], steel: true, sky: ['#f7d9c4', '#d98b6a'] },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=eng-lkg-rhyme-humpty&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(500);
};
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = ({ picture, BIG }) => new Promise((done) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = [...document.querySelectorAll('[kila]')].map((e) => e.components.kila)[0], el = c.el.sceneEl, { renderer } = el, live = el.object3D, V = THREE.Vector3;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99;
  const take = (scene, cam) => { const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(scene, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); return url; };
  const camera = (from, at, high) => { const far = from.distanceTo(at), cam = new THREE.PerspectiveCamera((2 * Math.atan(high / 2 / far) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld(true); return cam; };
  if (picture.play) {
    const [, , what, from, at, high] = picture.play, all = { egg: c.egg.group ?? c.egg.root, wall: c.court.wall, horse: c.horses.all[0].group, men: c.men.both.map((w) => w.group), kids: c.kids.both.map((w) => w.group) }, keep = new Set(what.flatMap((n) => all[n]).flat()), hidden = [], hide = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } };
    for (const o of c.set.children) if (![...keep].some((k) => k === o || (() => { let q = k; while (q) { if (q === o) return true; q = q.parent; } return false; })())) hide(o); for (const o of c.root.children) if (o !== c.set && !o.isLight && !(o.isObject3D && o.children.length === 0 && !o.isMesh)) hide(o); live.traverse((o) => { if (o.isMesh && o.visible) { let q = o; while (q && q !== c.root) q = q.parent; if (!q) hide(o); } });
    const off = c.set.position, P = (l) => new V(l[0] + off.x, l[1], l[2] + off.z); let eye, aim;
    if (at === 'horse') { const h = c.horses.all[0], head = new V(); h.group.updateWorldMatrix(true, true); let bone = null; h.group.traverse((o) => { if (o.isBone && /head/i.test(o.name) && !bone) bone = o; }); (bone ?? h.group).getWorldPosition(head); aim = head.clone().add(new V(0.12, -0.2, 0)); eye = head.clone().add(new V(-1.5, 0.12, 3.4)); } else if (at === 'men') { const g = c.men.both[1].group.position; aim = P([g.x - 0.12, 1.36, g.z]); eye = aim.clone().add(new V(0, 1.4, 0.22).sub(aim).normalize().multiplyScalar(3.4)); } else if (at === null) { aim = P(c.egg.at); aim.y += 0.02; eye = aim.clone().add(new V(...from).sub(new V(0, 1.4, 0))); } else { aim = P(at); eye = P(from); }
    live.add(back); const cam = camera(eye, aim, high), fog = live.fog; live.fog = null; const url = take(live, cam); live.fog = fog; live.remove(back); hidden.forEach((o) => { o.visible = true; }); done(url); return;
  }
  const room = new THREE.Scene(), key = new THREE.DirectionalLight('#fff0dc', 2.6), fill = new THREE.HemisphereLight('#e4ecff', '#c7a07c', 1.15), rim = new THREE.DirectionalLight('#ffe2b4', 1.5); key.position.set(-2.4, 3, 4); rim.position.set(3, 2, -2); room.add(key, fill, rim, back); room.environment = live.environment; room.environmentIntensity = 0.5; for (const l of [key, fill, rim]) l.intensity *= picture.light ?? 1; const cam = camera(new V(0, 0, 4), new V(0, 0, 0), 1.16);
  if (picture.snail) {
    // A garden snail: the shell is one tube wound up, thicker and thicker; the body long and soft, four feelers.
    const g = new THREE.Group(), rows = 150, ring = 20, pos = [], col = [], idx = [], A = new THREE.Color('#5d3517'), B = new THREE.Color('#e2b777'), C = new THREE.Color(); for (let i = 0; i <= rows; i += 1) { const k = i / rows, a = k * Math.PI * 2 * 3.2, r = 0.012 * Math.exp(a * 0.145), w = r * 0.62; for (let j = 0; j <= ring; j += 1) { const b = (j / ring) * Math.PI * 2, R = r + w * Math.cos(b); pos.push(Math.cos(a) * R, Math.sin(a) * R, w * 1.15 * Math.sin(b) + (1 - k) * 0.055 * (0.4 + k)); const band = 0.5 + 0.5 * Math.sin(b * 3 + 0.6), grow = 0.88 + 0.12 * Math.sin(a * 21); C.copy(B).lerp(A, Math.min(1, band * band * 0.95)).multiplyScalar(grow); col.push(C.r, C.g, C.b); if (i < rows && j < ring) { const p = i * (ring + 1) + j; idx.push(p, p + ring + 1, p + 1, p + 1, p + ring + 1, p + ring + 2); } } }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.setIndex(idx); s.computeVertexNormals(); const shell = new THREE.Mesh(s, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide })); shell.scale.setScalar(1.12); shell.rotation.set(-0.12, 0.35, 2.2); shell.position.set(0.09, 0.03, 0); g.add(shell);
    const skin = new THREE.MeshPhysicalMaterial({ color: '#c79a6b', roughness: 0.42, clearcoat: 0.35 }), line = new THREE.CatmullRomCurve3([[0.5, -0.29, 0], [0.3, -0.275, 0], [0, -0.26, 0], [-0.24, -0.24, 0.02], [-0.36, -0.12, 0.05], [-0.44, -0.02, 0.07]].map((p) => new V(...p))), body = new THREE.TubeGeometry(line, 60, 1, 18), bp = body.getAttribute('position'), n = new V(); for (let i = 0; i <= 60; i += 1) { const k = i / 60, o = line.getPointAt(k), w = 0.012 + 0.085 * Math.min(1, k * 2.1) * (1 - 0.35 * k) * (k > 0.93 ? Math.sqrt(Math.max(0.03, 1 - ((k - 0.93) / 0.07) ** 2)) : 1); for (let j = 0; j <= 18; j += 1) { const q = i * 19 + j; n.set(bp.getX(q), bp.getY(q), bp.getZ(q)).sub(o); const bump = 1 + 0.05 * Math.sin(i * 1.7 + j * 2.1); bp.setXYZ(q, o.x + n.x * w * bump, Math.max(-0.335, o.y + n.y * w * bump), o.z + n.z * w * 1.25 * bump); } } body.computeVertexNormals(); g.add(new THREE.Mesh(body, skin));
    for (const [x, y, z, l, lean] of [[-0.44, -0.05, 0.1, 0.25, 0.3], [-0.42, -0.04, 0.03, 0.25, 0.02], [-0.44, -0.06, 0.12, 0.11, 1.35], [-0.44, -0.07, 0.05, 0.11, 1.2]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.017, l, 10), skin); f.position.set(x - Math.sin(lean) * l / 2, y + Math.cos(lean) * l / 2, z); f.rotation.z = lean; const eye = new THREE.Mesh(new THREE.SphereGeometry(l > 0.15 ? 0.019 : 0.012, 14, 10), l > 0.15 ? new THREE.MeshPhysicalMaterial({ color: '#20130c', roughness: 0.2, clearcoat: 1 }) : skin); eye.position.set(x - Math.sin(lean) * l, y + Math.cos(lean) * l, z); g.add(f, eye); }
    g.position.set(0.02, 0.06, 0); room.add(g); done(take(room, cam)); return;
  }
  const [file, turn, tip, roll, size, x, y] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
  loader.load(`assets/models/${file}.glb`, ({ scene, animations }) => {
    const clip = animations[picture.clip ?? 0]; if (clip) { const m = new THREE.AnimationMixer(scene); m.clipAction(clip).play(); m.setTime(clip.duration * (picture.at ?? 0.3)); } scene.updateMatrixWorld(true); const g = new THREE.Group(), box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); const turned = new THREE.Group(); turned.add(scene); turned.scale.setScalar(size / Math.max(long.x, long.y, long.z)); turned.rotation.y = turn; g.add(turned); g.rotation.set(tip, 0, roll); g.position.set(x, y, 0); room.add(g);
    scene.traverse((m) => { if (m.isMesh) { m.frustumCulled = false; for (const k of [m.material].flat()) { if (k.metalness !== undefined) k.metalness = 0; k.envMapIntensity = 0.6; if (picture.steel) Object.assign(k, { metalness: 1, roughness: 0.22, envMapIntensity: 3.2 }) && k.color.set('#c9ced6'); } } }); setTimeout(() => done(take(room, cam)), 350);
  }, undefined, (e) => { console.error(String(e)); done(null); });
});
const plan = JSON.parse(await page.evaluate(() => document.querySelector('[kila]').components.kila.data.plan)), fall = plan.steps[2].lines[0].words[5][0] - 0.12, hug = plan.steps[7].lines[4].words[4][0] - 0.12, parts = [], only = process.env.ONLY?.split(',');
for (const [i, picture] of PICTURES.entries()) {
  if (only && !only.includes(picture.name)) continue; if (picture.play) await go(picture.play[0], picture.play[1] === 'fall' ? fall : picture.play[1] === 'hug' ? hug : picture.play[1]);
  const url = await page.evaluate(shoot, { picture, BIG }); if (!url) throw new Error(`no picture of ${picture.name}`); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % 6) * CELL, top: Math.floor(i / 6) * CELL }); console.log(picture.name);
}
await browser.close(); await sharp({ create: { width: CELL * 6, height: CELL * 3, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 88 }).toFile(OUT); console.log(OUT);
