/**
 * The big word of each step in "Patterns" (rangoli.js), always at the same place over the row: solid letters with a thin cream
 * edge, large in English, the Hindi word small under it. A word is written in the colour it names, and BIG is large and
 * SMALL is small.
 *
 * The canvas holds no colour, only yes-or-no answers (red: a letter or its edge; green: a letter; blue: which ink); the colours are given
 * here, so nothing can arrive with specks (Safari). The depth is the same picture laid eight times one before the other: one
 * draw call. Registers nothing.
 */
import { pop, quiet } from './rangoli-stuff.js';

const INKS = { red: [0.52, 0.006, 0.010], blue: [0.010, 0.060, 0.42], gold: [0.60, 0.235, 0.006], dark: [0.085, 0.022, 0.012] }, NAMES = Object.keys(INKS), LATIN = '"Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', LAYERS = 8, S = 160, PAD = 34; let face = null;
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[rangoli] could not load the Hindi letters', e)));
/** Metres of an English letter of size 1 (its whole line). */
const METRE = 0.40, SMALL = 0.62, WIDEST = 2.06;
function plate({ word, hindi }) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), font = (hi, px) => (hi ? `400 ${px}px "JaduHindi", sans-serif` : `800 ${px}px ${LATIN}`), measure = (list, hi, base) => { let w = 0; const parts = list.map(([text, ink, size = 1], i) => { const px = Math.round(base * size); c.font = font(hi, px); const wide = c.measureText(text).width, at = w; w += wide + (i < list.length - 1 ? base * 0.34 : 0); return { text, ink, px, at }; }); return { parts, w, hi }; };
  let base = S, one = measure(word, false, base); const most = (WIDEST / METRE) * S - PAD * 2; if (one.w > most) { base = Math.floor((base * most) / one.w); one = measure(word, false, base); } const two = measure(hindi, true, S * SMALL), W = Math.ceil(Math.max(one.w, two.w) + PAD * 2), y1 = PAD * 0.5 + S * 0.80, y2 = y1 + S * SMALL * 1.18, H = Math.ceil(y2 + S * SMALL * 0.42 + PAD * 0.4); canvas.width = W; canvas.height = H; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.lineJoin = 'round'; c.textBaseline = 'alphabetic'; c.globalCompositeOperation = 'lighter';
  for (const pass of ['edge', 'letter', 'ink']) for (const [row, y] of [[one, y1], [two, y2]]) for (const p of row.parts) { const x = (W - row.w) / 2 + p.at, fat = row.hi ? p.px * 0.05 : p.px * 0.012; c.font = font(row.hi, p.px); if (pass === 'edge') { c.strokeStyle = c.fillStyle = '#f00'; c.lineWidth = fat + (row.hi ? 13 : 17); c.strokeText(p.text, x, y); c.fillText(p.text, x, y); } else if (pass === 'letter') { c.strokeStyle = c.fillStyle = '#0f0'; c.lineWidth = fat; c.fillText(p.text, x, y); c.strokeText(p.text, x, y); } else { c.fillStyle = `rgb(0,0,${60 * NAMES.indexOf(p.ink)})`; const wide = c.measureText(p.text).width; c.fillRect(x - 12, y - p.px * 1.1, wide + 24, p.px * 1.5); } }
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 8; const k = METRE / S, plane = new THREE.PlaneGeometry(W * k, H * k), g = new THREE.InstancedBufferGeometry(); g.index = plane.index; for (const n of ['position', 'uv']) g.setAttribute(n, plane.getAttribute(n)); g.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1)), 1)); g.instanceCount = LAYERS;
  const u = { map: { value: map }, seen: { value: 1 }, dots: { value: new THREE.Vector2(1 / W, 1 / H) } }, mesh = quiet(new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'attribute float layer; varying vec2 vUv; varying float vLayer; void main() { vUv = uv; vLayer = layer; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, (layer - 1.0) * 0.045), 1.0); }',
    fragmentShader: `precision highp float; uniform sampler2D map; uniform float seen; uniform vec2 dots; varying vec2 vUv; varying float vLayer;
void main() { vec3 m = texture2D(map, vUv).rgb; float letter = smoothstep(0.35, 0.65, m.g), edge = smoothstep(0.35, 0.65, m.r), n = floor(m.b * 255.0 / 60.0 + 0.5), a; vec3 ink = n < 0.5 ? vec3(${INKS.red}) : n < 1.5 ? vec3(${INKS.blue}) : n < 2.5 ? vec3(${INKS.gold}) : vec3(${INKS.dark}), c;
  if (vLayer < 0.45) { a = edge; c = vec3(1.0, 0.90, 0.72) * mix(0.72, 1.0, vLayer * 2.2); } else { a = letter; c = vLayer > 0.99 ? ink * mix(0.86, 1.25, vUv.y) : ink * 0.35; }
  if (vLayer > 0.99) { float l = letter - smoothstep(0.35, 0.65, texture2D(map, vUv + vec2(-0.7, 0.9) * dots * 4.5).g); c = mix(c, c * 1.8 + vec3(0.06), 0.5 * clamp(l, 0.0, 1.0)); }
  gl_FragColor = vec4(c, a * seen);
  #include <colorspace_fragment>
}` }))); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false; return { mesh, u, map };
}
export class Words {
  constructor(on, list) { this.all = []; this.then = []; letters().finally(() => { if (this.gone) return; this.all = list.map((s) => { const p = plate(s); on.add(p.mesh); return p; }); this.then = list.map((s) => { if (!s.then) return null; const p = plate({ ...s, word: s.then }); on.add(p.mesh); return p; }); this.done = true; }); }
  /** Its middle at `at` [x, y, z, how large]; it comes at second `from` and goes with `gone` (0 to 1); from `second` on the other word of the step stands there. */
  show(i, from, t, gone, at, clock, second = Infinity) { [...this.all, ...(this.then ?? [])].forEach((b, m) => { if (!b) return; const n = m % this.all.length, later = m >= this.all.length, k = n === i ? (later ? pop(t, second, 0.4) : t < second ? pop(t, from, 0.45) : 0) : 0, clear = 1 - gone; b.mesh.visible = k > 0.3 && clear > 0.01; if (!b.mesh.visible) return; b.u.seen.value = clear; b.mesh.scale.setScalar(at[3] * k); b.mesh.position.set(at[0], at[1] + 0.004 * Math.sin(clock * 0.9), at[2]); }); }
  remove() { this.gone = true; for (const b of [...this.all, ...this.then]) { if (!b) continue; b.mesh.geometry.dispose(); b.map.dispose(); b.mesh.material.dispose(); } }
}
