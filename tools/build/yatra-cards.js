#!/usr/bin/env node
/**
 * The round pictures on the cards and stamps of the game in "Animals of the hot desert and the cold snow" (app/src/builders/yatra-khel.js), on one sheet of 10 x 2:
 *   app/assets/textures/yatra_cards.webp   above: camel, fox, lizard, snake, bear, penguin, yak, goat, desert, snow; below: the same eight, each making a funny face
 *
 * They are pictures of the lesson's own animals (tools/build/yatra-shapes.js, app/src/builders/yatra-janwar.js and yatra-shalk.js); the two lands are drawn here. Nothing of
 * anybody else is in them. The app must be running, and Google Chrome is needed:
 *   PORT=5333 node tools/serve.js      and then      BASE=http://localhost:5333/app/ node tools/build/yatra-cards.js
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';

const { chromium } = createRequire(import.meta.url)('playwright-core'), BASE = process.env.BASE ?? 'http://localhost:5333/app/', CELL = 320, BIG = 960;
/** File; the middle of the picture and how high it is, both in heads from between the eyes; where it is looked at from; ground, light and dark; the quiet pose and the funny one. */
const SAND = ['#fbe6bd', '#e3b06a'], COLD = ['#dcecf8', '#8fb6d8'], wide = { eyes: { wide: 1 } };
const HEADS = [
  { file: 'oont', mid: [0.12, -0.12, 0.1], high: 1.0, from: [0.55, 0.05, 1], sky: SAND, calm: { smile: 1 }, funny: { tongue: 0.8, curl: -0.5, jaw: 0.5, head: [0, 0, 0.32], ...wide } },
  { file: 'lomdi', mid: [0.04, 0.16, 0], high: 1.22, from: [0.42, 0.04, 1], sky: SAND, calm: { smile: 1 }, funny: { tongue: 0.8, curl: -0.4, jaw: 0.45, head: [0, 0, -0.34], earL: [0.5, 0.4, 0], ...wide } },
  { file: 'girgit', mid: [0.05, -0.12, -0.5], high: 2.3, from: [0.8, 0.42, 1], sky: SAND, calm: { smile: 1 }, funny: { jaw: 0.5, head: [0.1, -0.1, 0.4], ...wide } },
  { file: null, sky: SAND, calm: {}, funny: {} },
  { file: 'bhalu', mid: [0.1, -0.02, 0], high: 1.0, from: [0.40, 0.05, 1], sky: COLD, calm: { smile: 1 }, funny: { tongue: 0.8, curl: -0.5, jaw: 0.5, head: [0, 0, 0.32], ...wide } },
  { file: 'penguin', mid: [0, -0.25, 0], high: 1.9, from: [0.62, 0.05, 0.85], sky: COLD, calm: { smile: 1 }, funny: { jaw: 0.8, head: [0, 0, 0.5], ...wide } },
  { file: 'yaak', mid: [0.03, 0.0, 0], high: 1.35, from: [0.30, 0.05, 1], sky: COLD, calm: { smile: 1 }, funny: { tongue: 0.9, curl: 0.5, jaw: 0.4, head: [0, 0, -0.28], ...wide } },
  { file: 'bakri', mid: [0.05, 0.22, 0], high: 1.45, from: [0.50, 0.05, 1], sky: COLD, calm: { smile: 1 }, funny: { tongue: 0.8, curl: -0.4, jaw: 0.5, head: [0, 0, 0.34], ...wide } },
];
const LANDS = [
  '<rect width="320" height="320" fill="#8cc3e6"/><rect y="96" width="320" height="80" fill="#c9dfe4"/><circle cx="226" cy="84" r="34" fill="#ffe08a"/><path d="M0 190 Q70 128 160 172 T320 150 V320 H0Z" fill="#eab566"/><path d="M0 232 Q90 176 190 222 T320 204 V320 H0Z" fill="#dc9a48"/><path d="M190 222 Q250 246 320 204 V320 H120 Q170 262 190 222Z" fill="#c9803a"/><path d="M0 284 Q120 236 320 290 V320 H0Z" fill="#e9b05c"/><path d="M92 214 C96 176 90 160 92 128" stroke="#6d4426" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M92 158 L122 128 M92 170 L62 138" stroke="#6d4426" stroke-width="6" stroke-linecap="round"/><ellipse cx="92" cy="114" rx="40" ry="19" fill="#6f8f45"/><ellipse cx="60" cy="130" rx="26" ry="13" fill="#7fa04e"/><ellipse cx="126" cy="126" rx="26" ry="13" fill="#64823d"/>',
  '<rect width="320" height="320" fill="#3f7fc4"/><rect y="110" width="320" height="100" fill="#8fbbe2"/><path d="M-10 230 L70 92 L112 156 L170 66 L240 170 L272 128 L340 230Z" fill="#6f86a6"/><path d="M70 92 L112 156 L96 152 L82 172 L66 150 L46 168 L38 148Z M170 66 L240 170 L214 150 L192 172 L172 140 L148 160 L134 122Z M272 128 L340 230 L292 186 L262 176 L256 150Z" fill="#eef5fb"/><path d="M0 220 Q90 186 180 216 T320 208 V320 H0Z" fill="#dfeaf5"/><path d="M0 262 Q110 226 210 258 T320 250 V320 H0Z" fill="#f1f6fb"/><path d="M210 258 Q262 272 320 250 V320 H150 Q196 288 210 258Z" fill="#c4d8ec"/><g fill="#ffffff"><circle cx="54" cy="60" r="7"/><circle cx="122" cy="44" r="6"/><circle cx="236" cy="52" r="8"/><circle cx="276" cy="92" r="6"/><circle cx="98" cy="206" r="6"/><circle cx="206" cy="112" r="6"/><circle cx="28" cy="128" r="6"/></g>',
];

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 800, height: 600 } })).newPage(); page.on('pageerror', (e) => console.error(e.message)); page.on('console', (m) => { if (m.type() === 'error') console.error(m.text().slice(0, 600)); });
  await page.route('**/__cards.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><script>window.AFRAME_CDN_ROOT="lib/aframe-cdn/"</script><script src="lib/aframe.min.js"></script>' })); await page.goto(new URL('__cards.html', BASE).href);
  const cells = await page.evaluate(async ({ HEADS, BIG, base }) => {
    const { Janwar } = await import(`${base}src/builders/yatra-janwar.js`), { Saanp } = await import(`${base}src/builders/yatra-shalk.js`), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), V = THREE.Vector3; r.setPixelRatio(1); r.setSize(BIG, BIG); r.toneMapping = THREE.ACESFilmicToneMapping;
    const env = await new THREE.TextureLoader().loadAsync('assets/hdri/field.jpg'); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace; const out = [];
    for (const row of ['calm', 'funny']) for (const h of HEADS) {
      const s = new THREE.Scene(), set = new THREE.Group(); s.add(set); s.environment = env; s.environmentIntensity = 0.5; const key = new THREE.DirectionalLight('#ffe6c0', 2.9), rim = new THREE.DirectionalLight('#ffe0b0', 1.4); key.position.set(-1.6, 1.9, 3); rim.position.set(2.6, 2.2, -3); s.add(key, rim, new THREE.HemisphereLight('#dbe8ff', '#c39a6a', 1.25)); let a, p, at, eye, k, high;
      if (h.file) { a = await new Janwar(set, h.file).ready; p = { ...a.STAND, ...h[row], eyes: { ...a.STAND.eyes, ...h[row].eyes } }; k = a.k; high = h.high; const e = a.marks.eye.at; at = new V(h.mid[0] * k, e[1] + h.mid[1] * k, e[2] + h.mid[2] * k); eye = at.clone().add(new V(...h.from).normalize().multiplyScalar(k * 9)); p.spot = row === 'calm' ? eye.toArray() : [at.x, at.y - 0.6 * k, at.z + 1.5 * k]; }
      else { a = new Saanp(set); k = 0.2; high = 2.75; at = new V(0, 0.15, 0); eye = new V(0.5, 0.62, 1.6); const way = (d) => { const q = Math.max(0, d), u = q * 6.2, R = 0.155 - 0.05 * Math.min(1, Math.max(0, (q - 0.9) / 0.5)), y = 0.115 * Math.min(1, Math.max(0, (q - 0.85) / 0.45)); return [Math.sin(u) * R, y, Math.cos(u) * R]; }; p = { at: 1.92, way, lift: row === 'calm' ? 0.55 : 0.8, tongue: 1, spot: row === 'calm' ? eye.toArray() : [0, 0.1, 0.6], eyes: row === 'calm' ? { soft: 0.3 } : { wide: 1 }, x: 0, y: 0, z: 0, yaw: 0 }; }
      const cam = new THREE.PerspectiveCamera((2 * Math.atan((high * k) / 2 / eye.distanceTo(at)) * 180) / Math.PI, 1, 0.02, 60), out_ = eye.clone().sub(at).normalize(); cam.position.copy(eye); cam.lookAt(at);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(k * 60, k * 60), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color(h.sky[0]) }, b: { value: new THREE.Color(h.sky[1]) } }, depthWrite: false, vertexShader: 'varying vec4 q; void main() { q = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = q; }', fragmentShader: 'varying vec4 q; uniform vec3 a; uniform vec3 b; void main() { vec2 p = q.xy / q.w; gl_FragColor = vec4(mix(a, b, smoothstep(0.1, 1.15, length(p - vec2(-0.2, 0.25)))), 1.0); gl_FragColor = linearToOutputTexel(gl_FragColor); }' })); back.position.copy(at).addScaledVector(out_, -k * 14); back.quaternion.copy(cam.quaternion); back.renderOrder = -1; s.add(back);
      for (let i = 0; i < 3; i += 1) a.show(p, { clock: h.file ? 0.9 : 0.93, far: 0 }); r.render(s, cam); r.render(s, cam); out.push(r.domElement.toDataURL('image/png')); a.remove();
    } return out;
  }, { HEADS, BIG, base: new URL('.', BASE).pathname });
  const small = await Promise.all(cells.map((c) => sharp(Buffer.from(c.split(',')[1], 'base64')).resize(CELL, CELL, { kernel: 'lanczos3' }).toBuffer())), lands = await Promise.all(LANDS.map((s) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">${s}</svg>`)).resize(CELL, CELL).png().toBuffer())), n = HEADS.length, all = [...small.map((input, i) => ({ input, left: (i % n) * CELL, top: Math.floor(i / n) * CELL })), ...[0, 1].flatMap((y) => lands.map((input, i) => ({ input, left: (n + i) * CELL, top: y * CELL })))], file = path.join(process.env.OUT ?? TEXTURES_DIR, 'yatra_cards.webp');
  await sharp({ create: { width: CELL * (n + 2), height: CELL * 2, channels: 3, background: '#ffffff' } }).composite(all).webp({ quality: 88 }).toFile(file); console.log(path.basename(file));
} finally { await browser.close(); }
