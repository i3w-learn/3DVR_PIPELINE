// The fourteen round pictures on the cards of the game in "The Greedy Dog"
// (app/src/builders/puliya-khel.js), on one sheet of 5 x 3:
//   app/assets/textures/puliya_cards.webp
// They are photographs of the lesson's own dog, bone, bird and stream; only the ball, the shoes, the fish and the paper boat are
// models from the library (docs/CREDITS.md). The app must be running, and Google Chrome is needed:
//   PORT=5463 node tools/serve.js      and then
//   BASE=http://localhost:5463/app/ node tools/build/puliya-cards.js      (ONLY=sleepy,bone keeps the others)
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5463/app/', OUT = process.env.OUT ?? 'app/assets/textures/puliya_cards.webp', CELL = 320, BIG = 960, COLS = 5, ROWS = 3;
const GREEN = ['#eef4c4', '#93b765'], BLUE = ['#e4f3fb', '#7db2dc'], SAND = ['#fff1d2', '#e6b672'], ROSE = ['#ffe8d8', '#ea9168'], WATER = ['#b4ebea', '#2f8ea6'], NIGHT = ['#d6d0f4', '#6a65b0'];
/**
 * One picture each. `dog`: code that gives his pose (D: puliya-dog.js), standing at 0 before a plain ground; `bones`: where bones lie, [place, turn, size];
 * `held`: one in his mouth; `bowl`: his empty bowl; `bird`, `bread`, `leaf`: those too; `model`: [file, place, size, turn] from the library;
 * `mirror`: the lower half is the upper one seen in water; `tears`: he cries;
 * `at` the middle, `high` how many metres are shown, `from` where the camera is; `scene`: [step, second] a piece of the play itself.
 */
const PICTURES = [
  { name: 'hungry', dog: "D.as({ yaw: 0.42, neck: [0.1, 0.55], head: [0.02, 0.62, 0.12], jaw: 0.42, tongue: 1, belly: 0.9, smile: -0.2, brow: [1, -0.2], eyes: { wide: 0.7, sad: 0.4, lid: 0 }, earL: [0.1, 0.1, 0.5], earR: [0.1, 0.1, 0], tail: [0.1, 0.5, 0], spot: [0.2, 0.03, 0.5] }, D.SIT)", bowl: [0.19, 0, 0.33], at: [0.1, 0.34, 0.1], high: 0.9, sky: SAND },
  { name: 'sleepy', dog: "D.as({ yaw: 0.5, neck: [0.06, 0.85], head: [0.12, 0.42, 0.3], eyes: { lid: 1, happy: 0 }, smile: 0.2, earL: [0.2, 0.25, 0.5], earR: [0.2, 0.25, 0.5], tail: [0.05, 0.3, 0.6], brow: [0.6, -0.3] }, D.SIT)", at: [0.09, 0.36, 0.1], high: 0.74, sky: NIGHT },
  { name: 'angry', dog: "D.as({ yaw: 0.62, pitch: 0.1, neck: [-0.05, 1.05], head: [0, 0.2, 0], brow: [-2.4, 0.9], jaw: 0.2, smile: -1.6, bristle: 1, earL: [0.7, 0.1, 0], earR: [0.7, 0.1, 0], eyes: { wide: 0, lid: 0.45, happy: 0, soft: 0 }, tail: [1.25, 0.5, 0], spot: [0, 0.35, 3] })", at: [0.15, 0.37, 0.15], high: 0.7, sky: ROSE },
  { name: 'bone', bones: [[[0, 0.2, 0], [0.25, 0.25, 0.42], 1]], at: [0, 0.2, 0], high: 0.3, sky: BLUE },
  { name: 'ball', model: ['realredball', [0, 0.2, 0], 0.2, [0.3, 0.5, 0.35]], at: [0, 0.2, 0], high: 0.29, sky: GREEN },
  { name: 'shoe', model: ['realshoes', [0, 0.2, 0], 0.27, [0.45, 0.75, 0]], at: [0, 0.2, 0], high: 0.37, sky: SAND },
  { name: 'dog', dog: "D.as({ yaw: 0.4, neck: [0, 0.1], head: [0, 0.05, 0.12], jaw: 0.34, tongue: 0.8, smile: 1, eyes: { lid: 0, soft: 0.3, wide: 0.2 }, brow: [0.4, 0.5], earR: [0, 0.02, 0], spot: [0.1, 0.55, 3] }, D.SIT)", at: [0.06, 0.49, 0.05], high: 0.74, sky: GREEN },
  { name: 'leaf', leaf: [[0, 0.2, 0], [1.05, 0.75, 0.35]], at: [0, 0.205, 0], high: 0.235, sky: BLUE },
  { name: 'himself', dog: "D.as({ yaw: 0.25, neck: [0.95, 0.05], head: [-0.45, 0.02, 0.06], smile: 0.8, jaw: 0.1, eyes: { lid: 0, soft: 0.3, wide: 0.3, happy: 0 }, brow: [0.5, 0.4], earR: [0, 0.3, 0], earL: [0, 0.1, 0.1], spot: [0.12, 0.2, 3] })", at: [0.135, 0.482, 0.4], high: 0.66, sky: ['#fff4d6', '#f3cf94'], mirror: true },
  { name: 'fish', model: ['realgoldfish', [0, 0.2, 0], 0.28, [0, 1.35, 0]], at: [0, 0.2, 0], high: 0.36, sky: WATER },
  { name: 'boat', model: ['realpaperboat', [0, 0.2, 0], 0.28, [0.12, 0.7, 0]], at: [0, 0.2, 0], high: 0.31, sky: WATER },
  { name: 'sharing', dog: "D.as({ yaw: 0.5, neck: [0, 0.55], head: [0.05, 0.3, -0.16], smile: 1, jaw: 0.2, tongue: 0.2, eyes: { lid: 0, soft: 0.4, happy: 1 }, brow: [0.5, 0.4], earR: [0, 0.05, 0], spot: [0.33, 0.1, 0.35] }, D.SIT)", bird: [0.36, 0, 0.26, -0.9], bread: [[0.225, 0.05, 0.4], 2.2, 2.1], at: [0.18, 0.325, 0.12], high: 0.96, sky: SAND },
  { name: 'crying', dog: "D.as({ yaw: 0.22, neck: [0.1, 0.12], head: [0.02, 0.05, 0.12], brow: [2.4, -1.3], smile: -2, jaw: 0.3, eyes: { lid: 0.5, sad: 1, wet: 1, wide: 0, happy: 0, soft: 0 }, earL: [0.4, 0.3, 0.6], earR: [0.6, 0.45, 0.5], tail: [0.05, 0.3, 0.6], spot: [0.12, 0.1, 3] }, D.SIT)", tears: true, at: [0.06, 0.53, 0.1], high: 0.56, sky: BLUE },
  { name: 'grabbing', dog: "D.as({ yaw: 1.25, hip: [-0.05, -0.05], pitch: -0.06, neck: [0.02, 1.25], head: [0, -0.15, 0], jaw: 0.14, smile: -1.5, brow: [-2.6, 0.9], bristle: 0.8, earL: [0.8, 0.1, 0], earR: [0.8, 0.1, 0], eyes: { wide: 0.3, lid: 0 }, tail: [1.1, 0.7, 0], spot: [1.5, 0.3, 0.6] })", bird: [0.64, 0.255, 0.17, -1.4, 0.9], bread: [[0.455, 0.35, 0.17], 1.5, 1.9, 1.2], at: [0.43, 0.385, 0.1], high: 0.8, sky: NIGHT },
];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; });
await page.goto(`${BASE}?role=teacher&lesson=eng-lkg-story-greedy-dog&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
const go = async (step, t) => {
  for (;;) { const at = Number((await page.textContent('#position')).split('/')[0]); if (at === step) break; await page.click(`[data-action="${at < step ? 'next' : 'back'}"]`); await page.waitForTimeout(160); }
  await page.evaluate((seconds) => { const stage = document.querySelector('#stage'), pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), index = Number(document.querySelector('#position').textContent.split('/')[0]) - 1; stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index } })); pause(false); window.__ahead += seconds * 1000; pause(true); }, t); await page.waitForTimeout(600);
};
/** In the page: takes one picture of BIG x BIG points and gives it back. */
const shoot = async ({ picture, BIG }) => {
  const THREE = window.THREE ?? AFRAME.THREE, c = document.querySelector('[puliya]').components.puliya, el = c.el.sceneEl, { renderer } = el, live = el.object3D, { set } = c, V = THREE.Vector3, D = await import('/app/src/builders/puliya-dog.js'), hidden = [], extra = [], hide = (o) => { if (o?.visible) { o.visible = false; hidden.push(o); } };
  let model = null; if (picture.model) { const [file, at, size, turn] = picture.model, loader = new THREE.GLTFLoader(), draco = el.systems['gltf-model']?.getDRACOLoader?.(), meshopt = el.systems['gltf-model']?.getMeshoptDecoder?.(); if (draco) loader.setDRACOLoader(draco); if (meshopt) loader.setMeshoptDecoder(await meshopt); const { scene } = await loader.loadAsync(`assets/models/${file}.glb`); scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(scene, true), mid = box.getCenter(new V()), long = box.getSize(new V()); scene.position.sub(mid); model = new THREE.Group(); model.add(scene); model.scale.setScalar(size / Math.max(long.x, long.y, long.z)); model.position.set(...at); model.rotation.set(...turn, 'YXZ'); scene.traverse((m) => { m.frustumCulled = false; }); }
  // From here nothing waits: the play cannot move on in between.
  const at = set.localToWorld(new V(...picture.at)), high = picture.high * set.scale.y, fov = 22, far = high / 2 / Math.tan((fov / 2) * Math.PI / 180), cam = new THREE.PerspectiveCamera(fov, 1, 0.05, 400);
  if (picture.from) { const f = set.localToWorld(new V(...picture.from)); cam.position.copy(f); cam.fov = 2 * Math.atan(high / 2 / f.distanceTo(at)) * 180 / Math.PI; cam.updateProjectionMatrix(); } else cam.position.copy(at).add(new V(0, 0.22 * far, far)); cam.lookAt(at); cam.updateMatrixWorld(true);
  for (const w of [c.words.group, c.words.root, c.game.root]) hide(w); for (const card of c.game.cards) hide(card.group);
  const near = c.dog.body.near?.bind(c.dog.body);
  if (!picture.scene) {
    const keep = [], put = (o) => { set.add(o); extra.push(o); keep.push(o); return o; };
    if (picture.dog) { const pose = new Function('D', `return ${picture.dog}`)(D); c.dog.show({ ...pose, x: 0, y: 0, z: 0 }, { clock: 0.35, lid: 0 }); keep.push(c.dog.space); }
    if (picture.held) { c.bone.show(c.dog, { mouth: 1, swing: 0 }); keep.push(c.bone.mesh); } else { c.bone.show(c.dog, null); }
    for (const [p, r, s] of picture.bones ?? []) { const b = put(new THREE.Mesh(c.bone.mesh.geometry, c.bone.mesh.material)); b.position.set(...p); b.rotation.set(...r, 'YXZ'); b.scale.setScalar(s); b.frustumCulled = false; }
    if (picture.bowl) { c.bowl.show(picture.bowl, null); c.bowl.roti.visible = false; hidden.push(c.bowl.roti); keep.push(c.bowl.bowl); }
    if (picture.bread) { const [p, turn, size, lean = 0.5] = picture.bread, b = put(new THREE.Mesh(c.bowl.piece.geometry, c.bowl.piece.material)); b.position.set(...p); b.rotation.set(lean, turn, 0); b.scale.setScalar(size); }
    if (picture.bird) { const [x, y, z, face, flap = 0] = picture.bird, p = [x, y, z]; c.bird.show(flap ? 0.004 : 0.5, new V(0, 0.4, 0.3), { perch: { from: p, to: p, k: 1, face }, flap }); keep.push(c.bird.space); }
    if (picture.leaf) { c.leaf.show(...picture.leaf, true); keep.push(c.leaf.mesh); }
    if (model) put(model);
    if (picture.tears) { set.updateWorldMatrix(true, true); const round = new THREE.SphereGeometry(1, 20, 14), blue = new THREE.MeshPhysicalMaterial({ color: '#7cc8f4', emissive: '#2f8fd0', emissiveIntensity: 0.35, roughness: 0.08, clearcoat: 1 }), top = round.attributes.position; for (let i = 0; i < top.count; i += 1) { const y = top.getY(i), k = y > 0 ? 1 - 0.8 * y : 1; top.setXYZ(i, top.getX(i) * k, y * (y > 0 ? 1.7 : 1), top.getZ(i) * k); } round.computeVertexNormals(); for (const [x, y, z, r] of [[0.064, 0.64, 0.392, 0.021], [-0.064, 0.64, 0.392, 0.021], [0.082, 0.56, 0.385, 0.025], [-0.082, 0.55, 0.385, 0.025]]) { const b = put(new THREE.Mesh(round, blue)); b.position.copy(c.dog.spot('head', [x, y, z])); b.scale.setScalar(r); } }
    if (picture.dog) { const n = 64, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i += 1) { const r = Math.hypot(((i % n) - 31.5) / 32, (Math.floor(i / n) - 31.5) / 32), k = Math.max(0, 1 - r); d.set([60, 35, 30, 255 * 0.5 * k * k * (3 - 2 * k)], i * 4); } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const f = put(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }))); f.position.set(0.03, 0.002, 0.02); f.scale.set(0.85, 1, 0.75); }
    const up = new Set(); for (const k of keep) { k.visible = true; for (let q = k; q; q = q.parent) { up.add(q); if (q.visible === false) q.visible = true; } } const twins = new Set([...c.dog.twins, c.bone.twin, ...c.bird.twins]);
    live.traverse((o) => { if (!(o.isMesh || o.isSprite || o.isPoints) || !o.visible) return; let q = o; while (q && !keep.includes(q)) q = q.parent; if (!q || twins.has(o)) hide(o); });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy, 0.9999, 1.0); p = position.xy; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.15, length(p - vec2(-0.1, 0.15)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99; live.add(back); extra.push(back);
  }
  near?.(1); const fog = live.fog; if (!picture.scene) live.fog = null; live.updateMatrixWorld(true); const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(live, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); live.fog = fog; extra.forEach((o) => o.parent.remove(o)); hidden.forEach((o) => { o.visible = true; }); return url;
};
/** His face above, and the same face upside down below, in water: a little darker, blue-green, and it trembles. */
const mirrored = async (png) => {
  const N = BIG, H = N / 2, { data } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true }), out = Buffer.from(data);
  for (let y = H; y < N; y += 1) { const d = (y - H) / H, from = Math.max(0, Math.round(H - 1 - (y - H))), shift = Math.round(Math.sin(y * 0.085) * 5 * (0.3 + d)); for (let x = 0; x < N; x += 1) { const a = (from * N + Math.min(N - 1, Math.max(0, x + shift))) * 3, b = (y * N + x) * 3; [[0.62, 14], [0.86, 20], [0.9, 32]].forEach(([k, more], i) => { out[b + i] = Math.min(255, data[a + i] * k + more); }); } }
  const rings = `<svg width="${N}" height="${N}"><g fill="none" stroke="#fff"><path d="M0 ${H}H${N}" stroke-width="7" opacity=".85"/><ellipse cx="${N / 2}" cy="${H + 6}" rx="250" ry="26" stroke-width="6" opacity=".55"/><ellipse cx="${N / 2}" cy="${H + 8}" rx="390" ry="50" stroke-width="5" opacity=".35"/></g></svg>`;
  return sharp(out, { raw: { width: N, height: N, channels: 3 } }).composite([{ input: Buffer.from(rings), left: 0, top: 0 }]).png().toBuffer();
};
const only = process.env.ONLY?.split(','), parts = []; if (only) parts.push({ input: await fs.readFile(OUT), left: 0, top: 0 });
for (const [i, picture] of PICTURES.entries()) { if (only && !only.includes(picture.name)) continue; await go(...(picture.scene ?? [1, 6.5])); const url = await page.evaluate(shoot, { picture, BIG }); const png = Buffer.from(url.split(',')[1], 'base64'); parts.push({ input: await sharp(picture.mirror ? await mirrored(png) : png).resize(CELL, CELL, { kernel: 'lanczos3' }).removeAlpha().toBuffer(), left: (i % COLS) * CELL, top: Math.floor(i / COLS) * CELL }); console.log(picture.name); }
await browser.close(); const sheet = await sharp({ create: { width: CELL * COLS, height: CELL * ROWS, channels: 3, background: '#f6e2b8' } }).composite(parts).webp({ quality: 88 }).toBuffer(); await fs.writeFile(OUT, sheet); console.log(OUT, `${Math.round(sheet.length / 1024)} KB`);
