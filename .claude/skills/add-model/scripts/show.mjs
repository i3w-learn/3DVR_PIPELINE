// Photograph finished models on their own: four views of each on one sheet, with its measurements.
// It needs no lesson and no server running. It reads only what ships: app/assets/models/<id>.glb
// and app/assets/library.json, so what the picture shows is what a headset would get.
// Run from the root of the repo:
//   node .claude/skills/add-model/scripts/show.mjs <id> [<id> …]
//   e.g. node .claude/skills/add-model/scripts/show.mjs realpumpkin realcooker
// Writes .work/show/<id>.jpg (1600x1000, git ignores .work) and prints each path.
// The views: front (as the child sees it: models face +z), three-quarter, side, and from above.
// The grey floor is at y = 0 and its squares are 10 cm (1 m for a model over 2 m), so size,
// floating and sinking can be read off the picture.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';

const ROOT = process.cwd();
const require = createRequire(path.join(ROOT, 'package.json'));
const { chromium } = require('playwright-core');
const sharp = require('sharp');

const ids = process.argv.slice(2);
if (!ids.length) { console.log('usage: show.mjs <model id> [<model id> …]'); process.exit(1); }

const library = JSON.parse(await fs.readFile(path.join(ROOT, 'app/assets/library.json'), 'utf8')).models;
const missing = ids.filter((id) => !library[id]);
if (missing.length) {
  console.error(`Not in app/assets/library.json: ${missing.join(', ')}. Run "npm run content:std <id>" and "npm run content:library" first.`);
  process.exit(1);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const PAGE = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#e9edf0}</style>
<script src="/app/lib/aframe.min.js"></script>
<a-scene embedded style="width:800px;height:460px" vr-mode-ui="enabled: false" background="color: #e9edf0"
  renderer="antialias: true; colorManagement: true" gltf-model="dracoDecoderPath: /app/lib/draco/" light="defaultLightsEnabled: false">
  <a-entity light="type: hemisphere; color: #ffffff; groundColor: #9aa3ab; intensity: 1.9"></a-entity>
  <a-entity light="type: directional; color: #fff6e6; intensity: 2.2" position="2 4 3"></a-entity>
  <a-entity id="model"></a-entity>
</a-scene>`;

// Only this laptop can reach it, and only for as long as the pictures take.
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/__show.html') { response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(PAGE); return; }
  const file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(path.join(ROOT, 'app') + path.sep)) { response.writeHead(403).end(); return; }
  try {
    const bytes = await fs.readFile(file);
    response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 460 } })).newPage();
const errors = new Set();
page.on('pageerror', (e) => errors.add(String(e.message).slice(0, 200)));

const out = path.join(ROOT, '.work', 'show');
await fs.mkdir(out, { recursive: true });
let failed = 0;

for (const id of ids) {
  const entry = library[id];
  try {
    await page.goto(`${base}/__show.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.querySelector('a-scene')?.hasLoaded, null, { timeout: 60000 });
    const shots = await page.evaluate(async ({ file }) => {
      const THREE = AFRAME.THREE;
      const sceneEl = document.querySelector('a-scene');
      const el = document.querySelector('#model');
      await new Promise((resolve, reject) => {
        el.addEventListener('model-loaded', resolve, { once: true });
        el.addEventListener('model-error', () => reject(new Error('the model file did not load')), { once: true });
        el.setAttribute('gltf-model', `url(/app/assets/${file})`);
      });
      const mesh = el.getObject3D('mesh');
      // Measured where the model is drawn, not where its file says: a rigged
      // model's stored shape is its bind pose (docs/HOW-IT-WORKS.md §6).
      mesh.updateMatrixWorld(true);
      const box = new THREE.Box3();
      mesh.traverse((o) => {
        if (!o.isMesh) return;
        if (o.isSkinnedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
        else box.expandByObject(o, true);
      });
      const size = box.getSize(new THREE.Vector3());
      const middle = box.getCenter(new THREE.Vector3());
      const longest = Math.max(size.x, size.y, size.z);

      // The floor: y = 0, squares of 10 cm, or of 1 m under anything large.
      const square = longest > 2 ? 1 : 0.1;
      const cells = Math.max(6, Math.ceil((longest * 2.4) / square / 2) * 2);
      const grid = new THREE.GridHelper(cells * square, cells, 0x7d8790, 0xbcc4ca);
      sceneEl.object3D.add(grid);

      const renderer = sceneEl.renderer;
      const canvas = renderer.domElement;
      const camera = new THREE.PerspectiveCamera(38, canvas.width / canvas.height, longest / 100, longest * 100);
      const reach = longest * 1.65 + 0.02;
      const views = [
        ['front — as the child sees it', [0, 0.18, 1]],
        ['three-quarter', [0.72, 0.42, 0.72]],
        ['side', [1, 0.18, 0]],
        ['from above', [0.001, 1, 0.35]],
      ];
      await new Promise((r) => setTimeout(r, 700)); // textures settle a beat after the mesh
      const pictures = [];
      for (const [label, [x, y, z]] of views) {
        camera.position.copy(middle).add(new THREE.Vector3(x, y, z).normalize().multiplyScalar(reach));
        camera.lookAt(middle);
        camera.updateMatrixWorld(true);
        renderer.render(sceneEl.object3D, camera);
        pictures.push({ label, url: canvas.toDataURL('image/jpeg', 0.9) });
      }
      return { pictures, size: size.toArray(), base: box.min.y, square };
    }, { file: entry.file });

    // One sheet: 2 x 2 views over a strip of what the library measured.
    const W = 800, H = 460, STRIP = 80;
    const tiles = [];
    for (const [i, shot] of shots.pictures.entries()) {
      const left = (i % 2) * W, top = Math.floor(i / 2) * H;
      const bytes = await sharp(Buffer.from(shot.url.split(',')[1], 'base64')).resize(W, H, { fit: 'cover' }).toBuffer();
      tiles.push({ input: bytes, left, top });
      tiles.push({ input: Buffer.from(`<svg width="${W}" height="30" xmlns="http://www.w3.org/2000/svg"><text x="10" y="22" font-family="Helvetica" font-size="16" font-weight="700" fill="#2b333a">${shot.label.replace('—', '-')}</text></svg>`), left, top });
    }
    const ascii = (text) => String(text ?? '').replace(/[^\x20-\x7E]/g, '-').replace(/[<>&]/g, '');
    const cm = (m) => (m >= 1 ? `${m.toFixed(2)} m` : `${(m * 100).toFixed(1)} cm`);
    const [sx, sy, sz] = shots.size;
    const line1 = [id, `${cm(sy)} tall`, `${cm(sx)} wide`, `${cm(sz)} deep`, `base at y = ${(Math.abs(shots.base) < 0.0005 ? 0 : shots.base).toFixed(3)}`, `floor squares ${shots.square === 1 ? '1 m' : '10 cm'}`].join('  |  ');
    const line2 = [`${entry.triangles.toLocaleString('en-IN')} triangles`, `${entry.meshes} mesh(es)`, `${(entry.bytes / 1024).toFixed(0)} KB`, entry.clips.length ? `clips: ${entry.clips.join(', ')}` : 'does not move', entry.licence, ascii(entry.source).slice(0, 70)].join('  |  ');
    tiles.push({ input: Buffer.from(`<svg width="${W * 2}" height="${STRIP}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#1d2329"/><text x="14" y="32" font-family="Helvetica" font-size="21" font-weight="700" fill="#fff">${ascii(line1)}</text><text x="14" y="62" font-family="Helvetica" font-size="17" fill="#c3ccd3">${ascii(line2)}</text></svg>`), left: 0, top: H * 2 });
    const file = path.join(out, `${id}.jpg`);
    await sharp({ create: { width: W * 2, height: H * 2 + STRIP, channels: 3, background: '#e9edf0' } }).composite(tiles).jpeg({ quality: 88 }).toFile(file);
    console.log(`  ✓ ${id.padEnd(16)} ${cm(sy)} tall  ${entry.triangles} tris  → ${file}`);
  } catch (error) {
    failed += 1;
    console.error(`  ✗ ${id.padEnd(16)} ${error.message.split('\n')[0]}`);
  }
}

if (errors.size) console.error(`Page errors: ${[...errors].join(' | ')}`);
await browser.close();
server.close();
process.exitCode = failed ? 1 : 0;
