// The ten round pictures on the cards of the game in "Aloo Kachaloo"
// (app/src/builders/chauka-khel.js), on one sheet of 5 x 2:
//   app/assets/textures/chauka_cards.jpg
// They are photographs of the lesson's own things and of Aloo himself, who makes the
// faces: so the face on the card is the face the child has just seen.
// The app must be running, and Google Chrome is needed:
//   PORT=5333 node tools/serve.js      and then
//   BASE=http://localhost:5333/app/ node tools/build/chauka-cards.js
import { createRequire } from 'node:module';
import sharp from 'sharp';

const { chromium } = createRequire(import.meta.url)('playwright-core');
const BASE = process.env.BASE ?? 'http://localhost:5333/app/', OUT = process.env.OUT ?? 'app/assets/textures/chauka_cards.jpg', CELL = 320, BIG = 960, ACROSS = 5;
const CREAM = ['#fff3dc', '#eec48c'], LEAF = ['#eef4d8', '#a9c57c'], SKY = ['#e4f2f8', '#8fbdd6'], ROSE = ['#fde6dd', '#eda891'], NIGHT = ['#cfd3ee', '#6d78b4'], GREY = ['#dfe8f0', '#8fa6bd'], SUN = ['#fff4c9', '#f6c14d'], RED = ['#ffe0cf', '#e8795a'];

/** One picture each. `thing`: what of the lesson is seen; else a mood of his. `high`: how many metres of it; `up`: how far over his middle one looks. */
const PICTURES = [
  { name: 'basket', thing: ['basket'], high: 1.9, up: 0.2, from: [0.3, 1.0, 3], sky: LEAF },
  { name: 'pot', thing: ['pot'], high: 0.72, up: 0.25, from: [0.2, 0.3, 3], sky: SKY },
  { name: 'jar', thing: ['jar', 'lid'], high: 0.76, up: 0.27, from: [0.2, 0.3, 3], sky: CREAM },
  { name: 'sleeping', high: 0.98, up: 0.02, sky: NIGHT, own: { cloth: 1, bubble: 0.95 }, spot: { roll: 0.24, pitch: -0.12 }, mood: { lids: [1, 1], joy: 0.35, brow: [0.2, 0.2], mouth: { open: 0.12, up: 0.7, round: 0.5 } }, leaf: 0.6, belly: true },
  { name: 'eating', high: 0.86, up: 0.02, sky: CREAM, mood: { joy: 0.9, brow: [0.55, 0.55], look: [0, -0.5], mouth: { open: 0.95, wide: 0.45, up: 0.85 } }, eats: true },
  { name: 'running', high: 1.12, up: -0.03, sky: SKY, spot: { yaw: 0.72, roll: -0.1, pitch: 0.24 }, runs: true, mood: { joy: 0.9, brow: [0.5, 0.5], look: [-0.3, 0], mouth: { open: 0.5, wide: 0.75, up: 1 } }, leaf: -0.5 },
  { name: 'sad', high: 0.74, up: 0.03, sky: GREY, own: { tears: 1 }, clock: 7.35, mood: { wide: 0.5, damp: 1, knit: -1, joy: 0.1, brow: [0.4, 0.4], look: [0, 0.05], mouth: { open: 0.05, up: -0.85, pout: 1 } }, leaf: 0.95 },
  { name: 'happy', high: 0.74, up: 0.03, sky: SUN, mood: { joy: 1, happy: 1, lids: [1, 1], brow: [0.55, 0.55], mouth: { open: 0.85, wide: 0.75, up: 1 } }, leaf: 0 },
  { name: 'sleepy', high: 0.74, up: 0.03, sky: NIGHT, spot: { roll: 0.13 }, mood: { lids: [1, 1], brow: [0.9, 0.9], knit: -0.4, mouth: { open: 1.35, up: -0.1, round: 0.9 } }, leaf: 0.65 },
  { name: 'angry', high: 0.74, up: 0.03, sky: RED, spot: { pitch: 0.06 }, mood: { knit: 1, lids: [0.2, 0.2], brow: [-0.35, -0.35], look: [0, 0.1], mouth: { open: 0, up: -0.9, pout: 0.8 } }, leaf: 0, hips: true },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
await page.goto(`${BASE}?role=teacher&lesson=hin-nur-kavita-aloo&review=1&lang=hi`, { waitUntil: 'load' }); await page.waitForFunction(() => document.querySelector('#position')?.textContent, null, { timeout: 60000 }); await page.click('[data-action="pause"]'); await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);

/** In the page: he makes the face, everything else is put out of sight, and one picture of BIG x BIG points is taken. */
const shoot = ({ picture, BIG }) => {
  const { THREE } = AFRAME, c = document.querySelector('[chauka]').components.chauka, { el, set, root, aloo, things, near, drops } = c, { renderer, object3D: live } = el.sceneEl, V = THREE.Vector3, clock = picture.clock ?? 3.3, TOP = 0.56;
  let keep, middle; if (picture.thing) { keep = picture.thing.map((n) => things[n]); const p = things[picture.thing[0]].position; middle = [p.x, p.y, p.z]; } else {
    aloo.rest(); aloo.own = { cloth: 0, bubble: 0, tears: 0, wipe: 0, hold: 0, turned: 0, ...picture.own }; aloo.late = []; middle = [0, TOP + 0.452, -1.5]; aloo.spot(...middle, picture.spot ?? {});
    if (picture.runs) { aloo.feet[0].z += 0.2; aloo.feet[0].y += 0.12; aloo.feet[0].tip -= 0.6; aloo.feet[1].z -= 0.2; aloo.feet[1].y += 0.09; aloo.feet[1].tip += 0.9; aloo.wings(0.55, 1, [1, 1]); }
    const m = aloo.mood; Object.assign(m, picture.mood, { mouth: { open: 0, wide: 0, up: 0.5, round: 0, pout: 0, quiver: 0, skew: 0, ...picture.mood.mouth } }); aloo.leaf.droop = Math.max(0, picture.leaf ?? 0); aloo.leaf.x = Math.min(0, picture.leaf ?? 0);
    if (picture.belly) aloo.belly(1); if (picture.hips) for (const i of [0, 1]) aloo.idle(i, 1); if (picture.name === 'sad' || picture.name === 'sleepy') aloo.belly(1); if (picture.name === 'happy') aloo.sways(1.2, 0.6);
    keep = [aloo.turn, drops.mesh]; if (picture.eats) keep.push(near.dough);
    for (const f of aloo.late) f(); if (picture.eats) aloo.eats?.(near); aloo.flow = { x: 0, y: 0, z: 0 }; aloo.finish(clock); c.weep(clock);
  }
  const hidden = [], hide = (o) => { if (o.visible) { o.visible = false; hidden.push(o); } }, holds = (o) => keep.some((k) => { for (let q = k; q; q = q.parent) if (q === o) return true; return false; }); for (const o of set.children) if (!holds(o)) hide(o); for (const o of root.children) if (o !== set && !o.isLight && (o.isMesh || o.children.length)) hide(o); live.traverse((o) => { if (o.isMesh && o.visible) { let q = o; while (q && q !== root) q = q.parent; if (!q) hide(o); } });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(picture.sky[0]) }, b: { value: new THREE.Color(picture.sky[1]) } }, depthWrite: false, depthTest: false, toneMapped: false, vertexShader: 'varying vec2 p; void main() { gl_Position = vec4(position.xy / 30.0, 0.9999, 1.0); p = position.xy / 30.0; }', fragmentShader: 'varying vec2 p; uniform vec3 a; uniform vec3 b; void main() { gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.05, length(p - vec2(-0.1, 0.12)))), 1.0);\n#include <colorspace_fragment>\n}' })); back.frustumCulled = false; back.renderOrder = -99; live.add(back);
  const off = set.position, aim = new V(middle[0] + off.x, middle[1] + off.y + picture.up, middle[2] + off.z), eye = aim.clone().add(new V(...(picture.from ?? [0.12, 0.16, 3]))), cam = new THREE.PerspectiveCamera((2 * Math.atan(picture.high / 2 / eye.distanceTo(aim)) * 180) / Math.PI, 1, 0.05, 80); cam.position.copy(eye); cam.lookAt(aim); cam.updateMatrixWorld(true); live.updateMatrixWorld(true);
  const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio(); renderer.setPixelRatio(1); renderer.setSize(BIG, BIG, false); renderer.setRenderTarget(null); renderer.render(live, cam); const url = renderer.domElement.toDataURL('image/png'); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); live.remove(back); hidden.forEach((o) => { o.visible = true; }); return url;
};
const parts = []; for (const [i, picture] of PICTURES.entries()) { const url = await page.evaluate(shoot, { picture, BIG }); parts.push({ input: await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer(), left: (i % ACROSS) * CELL, top: Math.floor(i / ACROSS) * CELL }); console.log(picture.name); }
await browser.close(); await sharp({ create: { width: CELL * ACROSS, height: CELL * Math.ceil(PICTURES.length / ACROSS), channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 88 }).toFile(OUT); console.log(OUT);
