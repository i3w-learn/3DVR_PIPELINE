/**
 * The words on the kitchen wall. Hindi is the great word, solid as if cut from
 * wood and painted, on a clean light edge; what it means stands small under it.
 *
 * Hindi is set by the browser's own shaper, so that every sign sits where it
 * should. The canvas holds no colour and nothing half clear, only three yes-or-no
 * answers (red: letter or its edge; green: letter; blue: the word that is sung);
 * the colours are given here. So nothing can arrive with specks. The depth is the
 * same picture laid eight times one before the other: one draw call.
 */
import { clamp01, mix, smooth } from './sawan-stuff.js';

const FACE = 'ChaukaHindi', ROMAN = '"Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', LAYERS = 9;
let face = null; const letters = () => (face ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[chauka] could not load the Hindi letters', e)));
/** True when the letters are here: the first picture waits for them. */
export const lettersHere = () => document.fonts.check(`20px "${FACE}"`, 'क');

/** `rows` of { text, size, hindi, key: [before, word, after] }. `metre`: how tall a letter of size 1 is. */
function plate(rows, metre, deep) {
  const S = 150, PAD = 52, canvas = document.createElement('canvas'), c = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 8; map.minFilter = THREE.LinearMipmapLinearFilter; canvas.width = canvas.height = 4;
  const font = (r) => `${r.hindi ? 400 : r.weight ?? 800} ${S * r.size}px ${r.hindi ? `"${FACE}"` : ROMAN}, sans-serif`, wide = (r, s) => { c.font = font(r); return c.measureText(s).width; }, high = rows.map((r) => S * r.size * (r.high ?? (r.hindi ? 1.62 : 1.24))), W = Math.max(...rows.map((r) => wide(r, r.text))) + PAD * 2, H = high.reduce((a, b) => a + b, 0) + PAD * 1.2; canvas.width = Math.ceil(W); canvas.height = Math.ceil(H); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.lineJoin = 'round'; c.textBaseline = 'alphabetic'; c.globalCompositeOperation = 'lighter';
  let y = PAD * 0.6; const lines = rows.map((r, i) => { const base = y + high[i] * (r.hindi ? 0.74 : 0.82), x = (canvas.width - wide(r, r.text)) / 2; y += high[i]; return { r, x, base }; });
  for (const pass of ['edge', 'letter', 'key']) for (const { r, x, base } of lines) { c.font = font(r); const fat = S * r.size * (r.hindi ? 0.05 : 0.0); if (pass === 'edge') { c.strokeStyle = '#f00'; c.lineWidth = fat + S * (0.13 + 0.09 * r.size); c.strokeText(r.text, x, base); } else if (pass === 'letter') { c.strokeStyle = c.fillStyle = '#0f0'; c.lineWidth = Math.max(0.5, fat); c.fillText(r.text, x, base); if (fat) c.strokeText(r.text, x, base); } else if (r.key) { const [a, k] = r.key, from = x + wide(r, a), to = from + wide(r, k); c.fillStyle = '#00f'; c.fillRect(from - 2, base - S * r.size * 1.2, to - from + 4, S * r.size * 1.6); } }
  map.needsUpdate = true; const base = new THREE.PlaneGeometry(canvas.width * metre / S, canvas.height * metre / S), g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'uv']) g.setAttribute(k, base.getAttribute(k)); g.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1)), 1)); g.instanceCount = LAYERS;
  const u = { map: { value: map }, seen: { value: 1 }, gold: { value: 0 }, deep: { value: deep } }, mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'attribute float layer; varying vec2 vUv; varying float vLayer; uniform float deep; void main() { vUv = uv; vLayer = layer; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, (layer - 1.0) * deep), 1.0); }',
    fragmentShader: `precision highp float; uniform sampler2D map; uniform float seen; uniform float gold; varying vec2 vUv; varying float vLayer;
void main() { vec3 m = texture2D(map, vUv).rgb; float letter = smoothstep(0.35, 0.65, m.g), edge = smoothstep(0.35, 0.65, m.r), key = step(0.5, m.b) * gold; bool top = vLayer > 0.99; vec3 red = vec3(0.6, 0.045, 0.03), side = vec3(0.23, 0.018, 0.016), sun = vec3(0.93, 0.44, 0.03), c; float a;
  if (vLayer < 0.3) { a = edge; c = vLayer < 0.2 ? vec3(0.62, 0.42, 0.24) : vec3(1.0, 0.93, 0.78); } else { a = letter; c = top ? mix(red, sun, key) * mix(0.86, 1.14, vUv.y) : mix(side, vec3(0.36, 0.1, 0.01), key); }
  // The upper left edge of each letter catches the window.
  if (top) { float l = letter - smoothstep(0.35, 0.65, texture2D(map, vUv + vec2(-0.7, 0.9) / vec2(textureSize(map, 0)) * 4.0).g); c = mix(c, vec3(1.0, 0.72, 0.5), 0.5 * clamp(l, 0.0, 1.0)); }
  gl_FragColor = vec4(c, a * seen);
  #include <colorspace_fragment>
}` })); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.userData = { castShadow: false, receiveShadow: false }; return { mesh, u, map, wide: canvas.width * metre / S, high: canvas.height * metre / S };
}
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);

export class Words {
  /** `list` of the steps: `word`: [hindi, english]; `lines`: { said: two rows of [before, word, after] }. */
  constructor(set, list) {
    this.set = set; this.all = new Map(); this.lines = []; this.made = letters().then(() => { if (this.gone) return; for (const s of list) { if (s.word && !this.all.has(s.word[0])) { const p = plate([{ text: s.word[0], size: 1, hindi: true }, { text: s.word[1], size: 0.34 }], s.word[0].length > 7 ? 0.5 : 0.6, 0.065); p.mesh.visible = false; set.add(p.mesh); this.all.set(s.word[0], p); } }
      const song = list.find((s) => s.lines?.length > 4); this.lines = (song?.lines.slice(0, 4) ?? []).map(({ said, means }) => { const rows = said.map(([before, word, after]) => ({ text: [before, word, after].filter(Boolean).join(' '), size: 1, hindi: true, high: 1.42, key: word ? [before ? `${before} ` : '', word] : null })), p = plate([...rows, { text: means, size: 0.464, weight: 600 }], 0.329, 0.04); p.mesh.visible = false; set.add(p.mesh); return p; }); });
  }
  begin() { for (const p of [...this.all.values(), ...this.lines]) p.mesh.visible = false; }
  put(p, from, t, gone, at, clock) { const k = 1 - gone, s = pop(clamp01((t - from) / 0.42)); if (!p || t < from || k < 0.02) return false; p.mesh.visible = true; p.mesh.position.set(at[0], at[1] + 0.01 * Math.sin(clock * 0.9) + 0.12 * smooth(gone), at[2]); p.mesh.scale.setScalar(Math.max(0.001, s * (at[3] ?? 1))); p.mesh.rotation.y = at[4] ?? 0; p.u.seen.value = k; return true; }
  /** The great word of a step, since second `from`; `gone` 0 to 1: how far it has left again. */
  say(word, from, t, gone, at, clock) { this.put(word && this.all.get(word[0]), from, t, gone, at, clock); }
  /** A line of the great song; its word turns to gold when it is sung. */
  line(n, from, key, t, gone, at, clock) { const p = this.lines[n]; if (this.put(p, from, t, gone, at, clock)) p.u.gold.value = smooth((t - key + 0.05) / 0.16); }
  remove() { this.gone = true; for (const p of [...this.all.values(), ...this.lines]) p.map.dispose(); }
}
export { mix };
