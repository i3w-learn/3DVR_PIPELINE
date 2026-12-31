#!/usr/bin/env node
/**
 * Takes the pictures of the trees that stand far off in "Monuments of India": each grown tree of "Trees around us" (chhaon-ped.js) is seen once from the side.
 *
 *   PORT=5881 node tools/serve.js &   node tools/build/dharohar-trees.js [http://localhost:5881/app/]
 *
 * Writes app/assets/textures/dharohar_ped.webp (its own colour and outline, four by two) and dharohar_pedlight.webp (how much light reaches each place from the left, the
 * right and from above), so that every place of the lesson lights them from where its own sun stands. Prints how wide a cell is in metres (CELLS in dharohar-ped.js).
 * Needs Google Chrome.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright-core';
import sharp from 'sharp';

const base = process.argv[2] ?? 'http://localhost:5881/app/', out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../app/assets/textures');
/** kind, turn, how slim, name */
const LIST = [['neem', 0.4, 1, 'neem'], ['neem', 2.6, 1, 'neem2'], ['mango', 0.9, 1, 'jamun'], ['peepal', 0.5, 1, 'peepal'], ['banyan', 0.3, 1, 'banyan'], ['coconut', 0.5, 1, 'palm'], ['coconut', 2.4, 1, 'palm2'], ['mango', 2.2, 0.3, 'ashoka']], S = 512;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), page = await browser.newPage({ viewport: { width: 900, height: 700 } }); page.on('pageerror', (e) => console.log('page:', e.message));
await page.goto(`${base}?role=teacher&lesson=gk-ukg-monuments&review=1&lang=en`, { waitUntil: 'load' }); await page.waitForFunction(() => window.THREE && document.querySelector('[dharohar]')?.components.dharohar.state, null, { timeout: 90000 });
const cells = await page.evaluate(async ([list, S]) => {
  const { Ped, skinsReady } = await import('/app/src/builders/chhaon-ped.js'), { U } = await import('/app/src/builders/chhaon-stuff.js'); U.wind.value = 0; const big = S * 2, gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setSize(big, big, false); gl.setClearColor(0, 0); gl.toneMapping = THREE.NoToneMapping; document.querySelector('a-scene').renderer.setAnimationLoop(null);
  const wait = (f) => new Promise((r) => { const go = () => (f() ? r() : setTimeout(go, 60)); go(); }), res = [];
  for (const [kind, turn, slim, name] of list) {
    const scene = new THREE.Scene(), on = new THREE.Group(); scene.add(on); const p = new Ped(on, kind); await wait(() => p.done && skinsReady()); p.detail('near'); p.group.rotation.y = turn; on.scale.set(slim, 1, slim); on.updateMatrixWorld(true);
    const all = new THREE.AmbientLight('#ffffff', Math.PI), sun = new THREE.DirectionalLight('#ffffff', Math.PI); scene.add(all, sun, sun.target); const shoot = (cam) => { gl.render(scene, cam); const c = document.createElement('canvas'); c.width = c.height = big; c.getContext('2d').drawImage(gl.domElement, 0, 0); return c; };
    /* how large: seen once in a wide frame */ let H = p.head.tall * 2.4, cam = new THREE.OrthographicCamera(-H / 2, H / 2, H, 0, 0.1, 200); cam.position.set(0, 0, 80); cam.lookAt(0, 0, 0); sun.intensity = 0; for (let k = 0; k < 4; k += 1) { shoot(cam); await new Promise((r) => setTimeout(r, 120)); } const d = shoot(cam).getContext('2d').getImageData(0, 0, big, big).data; let l = big, r = 0, t = big; for (let y = 0; y < big; y += 1) for (let x = 0; x < big; x += 1) if (d[(y * big + x) * 4 + 3] > 100) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); }
    const half = Math.max(big / 2 - l, r - big / 2) / big * H, tall = (1 - t / big) * H, W = Math.max(half * 2, tall) * 1.03; cam = new THREE.OrthographicCamera(-W / 2, W / 2, W, 0, 0.1, 200); cam.position.set(0, 0, 80); cam.lookAt(0, 0, 0); const shots = [shoot(cam)]; all.intensity = 0.0; sun.intensity = Math.PI; for (const to of [[-0.86, 0.25, 0.45], [0.86, 0.25, 0.45], [0, 1, 0.25]]) { sun.position.set(...to).multiplyScalar(50); shots.push(shoot(cam)); }
    res.push({ name, wide: +W.toFixed(2), tall: +tall.toFixed(2), shots: shots.map((c) => c.toDataURL('image/png')) }); p.remove(); }
  return res; }, [LIST, S]); await browser.close();
const A = [], L = []; for (const [i, c] of cells.entries()) {
  const raw = await Promise.all(c.shots.map((s) => sharp(Buffer.from(s.split(',')[1], 'base64')).ensureAlpha().raw().toBuffer())), n = S * S * 4, a = Buffer.alloc(n), b = Buffer.alloc(S * S * 3), lin = (v) => { const q = v / 255; return q <= 0.04045 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4; }, enc = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) { let w = 0; const s = [0, 0, 0], g = [0, 0, 0, 0]; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const at = ((y * 2 + v) * S * 2 + x * 2 + u) * 4, k = raw[0][at + 3] / 255; w += k; for (let q = 0; q < 3; q += 1) s[q] += k * lin(raw[0][at + q]); raw.forEach((r, q) => { g[q] += k * (0.3 * lin(r[at]) + 0.55 * lin(r[at + 1]) + 0.15 * lin(r[at + 2])); }); } const o = y * S + x; if (w > 0) for (let q = 0; q < 3; q += 1) { a[o * 4 + q] = enc(s[q] / w); b[o * 3 + q] = Math.min(255, 255 * 0.8 * g[q + 1] / Math.max(1e-4, g[0])); } a[o * 4 + 3] = (w / 4) * 255; /* no mangoes on a jamun or an ashoka */ if ((i === 2 || i === 7) && a[o * 4] - a[o * 4 + 2] > 70 && a[o * 4] > a[o * 4 + 1] * 0.98) a.set([38, 60, 26], o * 4); }
  /* what lies just outside the outline has the colour of its neighbour, so that no dark rim is seen from far */ for (let k = 0; k < 14; k += 1) { const full = Buffer.from(a); for (let y = 1; y < S - 1; y += 1) for (let x = 1; x < S - 1; x += 1) { const o = y * S + x; if (full[o * 4] + full[o * 4 + 1] + full[o * 4 + 2]) continue; let m = 0; const s = [0, 0, 0], e = [0, 0, 0]; for (const q of [o - 1, o + 1, o - S, o + S]) if (full[q * 4] + full[q * 4 + 1] + full[q * 4 + 2]) { m += 1; for (let z = 0; z < 3; z += 1) { s[z] += full[q * 4 + z]; e[z] += b[q * 3 + z]; } } if (m) for (let z = 0; z < 3; z += 1) { a[o * 4 + z] = s[z] / m; b[o * 3 + z] = e[z] / m; } } }
  const left = (i % 4) * S, top = (i >> 2) * S; A.push({ input: a, raw: { width: S, height: S, channels: 4 }, left, top }); L.push({ input: b, raw: { width: S, height: S, channels: 3 }, left, top }); console.log(JSON.stringify({ name: c.name, wide: c.wide, tall: c.tall })); }
await sharp({ create: { width: S * 4, height: S * 2, channels: 4, background: { r: 60, g: 80, b: 40, alpha: 0 } } }).composite(A.map((q) => ({ ...q, blend: 'source' in q ? q.blend : 'over' }))).webp({ quality: 84, alphaQuality: 90, exact: true, effort: 6 }).toFile(path.join(out, 'dharohar_ped.webp'));
await sharp({ create: { width: S * 4, height: S * 2, channels: 3, background: '#808080' } }).composite(L).webp({ quality: 80, effort: 6 }).toFile(path.join(out, 'dharohar_pedlight.webp'));
