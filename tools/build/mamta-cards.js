#!/usr/bin/env node
/**
 * The heads on the cards of the game in "Animals and their babies" (app/src/builders/mamta-khel.js), on one sheet of 5 x 2:
 *   app/assets/textures/mamta_cards.webp     above: cow, sheep, dog, cat, hen; below: the same five, each making a funny face
 *
 * They are pictures of the lesson's own animals (tools/build/mamta-shapes.js, app/src/builders/mamta-janwar.js); nothing of anybody else is in them.
 * The app must be running, and Google Chrome is needed:
 *   PORT=5333 node tools/serve.js      and then
 *   BASE=http://localhost:5333/app/ node tools/build/mamta-cards.js
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.env.BASE ?? 'http://localhost:5333/app/', CELL = 384, BIG = 1152;
/** File; the middle of the picture and how high it is, both in heads from between the eyes; where it is looked at from; ground, light and dark; the quiet pose and the funny one. */
const HEADS = [
  { file: 'gai', mid: [0, -0.03, 0.0], high: 1.06, from: [0.42, 0.06, 1], sky: ['#cfe6c0', '#6f9a58'], calm: { smile: 1, earL: [0.1, 0.3, 0], earR: [0.1, 0.3, 0] }, funny: { tongue: 1, curl: 0.75, jaw: 0.35, head: [0, 0, 0.30], earL: [0.6, 0.5, 0], earR: [-0.5, 0.1, 0], eyes: { wide: 1 } } },
  { file: 'bhed', mid: [0.02, -0.01, 0.0], high: 0.92, from: [0.42, 0.06, 1], sky: ['#8fb7d8', '#3f6f9c'], calm: { smile: 1, earL: [0.1, 0.3, 0], earR: [0.1, 0.3, 0] }, funny: { tongue: 0.75, curl: -0.6, jaw: 0.55, head: [0, 0, -0.32], earL: [0.7, 0.5, 0], earR: [0.7, 0.5, 0], eyes: { wide: 1 } } },
  { file: 'kutta', mid: [0, 0.0, 0.0], high: 0.84, from: [0.42, 0.06, 1], sky: ['#cde3ea', '#5f97ab'], calm: { smile: 1, jaw: 0.18, tongue: 0.25, curl: -0.4 }, funny: { tongue: 1, curl: -0.9, jaw: 0.60, head: [0, -0.05, 0.38], earL: [0.7, 0.2, 0], earR: [-0.1, 0, 0], eyes: { wide: 1 } } },
  { file: 'billi', mid: [0, 0.05, 0.0], high: 0.76, from: [0.36, 0.06, 1], sky: ['#f3d9b4', '#b9804a'], calm: { smile: 1 }, funny: { tongue: 0.35, curl: 0.2, jaw: 0.4, head: [0, 0, -0.36], earL: [0, -0.7, 0], earR: [0, 0.4, 0], eyes: { wide: 1 } } },
  { file: 'murgi', mid: [0, 0.0, 0.0], high: 1.5, from: [0.78, 0.08, 0.72], sky: ['#d8ecc4', '#7ca35a'], calm: { smile: 1 }, funny: { jaw: 1, head: [0.15, -0.15, 0.55], eyes: { wide: 1 } } },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage(); page.on('pageerror', (e) => console.error(e.message));
  await page.route('**/__cards.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><script>window.AFRAME_CDN_ROOT="lib/aframe-cdn/"</script><script src="lib/aframe.min.js"></script>' })); await page.goto(new URL('__cards.html', BASE).href);
  const cells = await page.evaluate(async ({ HEADS, BIG, base }) => {
    const { Janwar } = await import(`${base}src/builders/mamta-janwar.js`), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), V = THREE.Vector3; r.setPixelRatio(1); r.setSize(BIG, BIG); r.toneMapping = THREE.ACESFilmicToneMapping;
    const env = await new THREE.TextureLoader().loadAsync('assets/hdri/field.jpg'); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace; const out = [];
    for (const row of ['calm', 'funny']) for (const h of HEADS) {
      const s = new THREE.Scene(), set = new THREE.Group(); s.add(set); s.environment = env; s.environmentIntensity = 0.5; const key = new THREE.DirectionalLight('#ffe6c0', 2.9), rim = new THREE.DirectionalLight('#ffe0b0', 1.4); key.position.set(-1.6, 1.9, 3); rim.position.set(2.6, 2.2, -3); s.add(key, rim, new THREE.HemisphereLight('#dbe8ff', '#c39a6a', 1.25));
      const a = await new Janwar(set, h.file).ready, p = { ...a.STAND, ...h[row], eyes: { ...a.STAND.eyes, ...h[row].eyes } }, k = a.k, e = a.marks.eye.at, at = new V(h.mid[0] * k, e[1] + h.mid[1] * k, e[2] + h.mid[2] * k), eye = at.clone().add(new V(...h.from).normalize().multiplyScalar(k * 9)), cam = new THREE.PerspectiveCamera((2 * Math.atan((h.high * k) / 2 / (k * 9)) * 180) / Math.PI, 1, k * 0.5, k * 60); cam.position.copy(eye); cam.lookAt(at); p.spot = row === 'calm' ? eye.toArray() : [at.x, at.y - 0.6 * k, at.z + 1.5 * k];
      const back = new THREE.Mesh(new THREE.PlaneGeometry(k * 40, k * 40), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(h.sky[0]) }, b: { value: new THREE.Color(h.sky[1]) } }, depthWrite: false, vertexShader: 'varying vec4 q; void main() { q = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = q; }', fragmentShader: 'varying vec4 q; uniform vec3 a; uniform vec3 b; void main() { vec2 p = q.xy / q.w; gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.15, length(p - vec2(-0.2, 0.25)))), 1.0); gl_FragColor = linearToOutputTexel(gl_FragColor); }' })); back.position.copy(at).add(new V(...h.from).normalize().multiplyScalar(-k * 12)); back.quaternion.copy(cam.quaternion); back.renderOrder = -1; s.add(back);
      for (let i = 0; i < 3; i += 1) a.show(p, { clock: 0.9 }); r.render(s, cam); r.render(s, cam); out.push(r.domElement.toDataURL('image/png')); a.remove();
    } return out;
  }, { HEADS, BIG, base: new URL('.', BASE).pathname });
  const small = await Promise.all(cells.map((c) => sharp(Buffer.from(c.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer())), n = HEADS.length, file = path.join(process.env.OUT ?? TEXTURES_DIR, 'mamta_cards.webp');
  await sharp({ create: { width: CELL * n, height: CELL * 2, channels: 3, background: '#ffffff' } }).composite(small.map((input, i) => ({ input, left: (i % n) * CELL, top: Math.floor(i / n) * CELL }))).webp({ quality: 88 }).toFile(file); console.log(path.basename(file));
} finally { await browser.close(); }
