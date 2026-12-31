/**
 * The words in the evening air over the table. Hindi is the great word: solid letters of a deep red brown with a thin
 * cream edge, so that every sign stays open before the bright sky; what it means stands small and lighter under it. In a
 * line of the song the great word turns a bright red orange when it is sung.
 *
 * Hindi is set by the browser's own shaper, so that every sign sits where it should. The canvas holds no colour and
 * nothing half clear, only three yes-or-no answers (red: letter or its edge; green: letter; blue: the word that is
 * sung); the colours are given here. So nothing can arrive with specks. The depth is the same picture laid nine times
 * one before the other: one draw call.
 */
import { clamp01, smooth } from './amrai-jagah.js';

const FACE = 'AmraiHindi', ROMAN = '"Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', LAYERS = 9;
let face = null; const letters = () => (face ??= new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[amrai] could not load the Hindi letters', e)));

/** `rows` of { text, size, hindi, key: [before, word, after] }. `metre`: how tall a letter of size 1 is. */
function plate(rows, metre, deep) {
  const S = 150, PAD = 52, canvas = document.createElement('canvas'), c = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 8; map.minFilter = THREE.LinearMipmapLinearFilter; canvas.width = canvas.height = 4;
  const font = (r) => `${r.hindi ? 400 : 600} ${S * r.size}px ${r.hindi ? `"${FACE}"` : ROMAN}, sans-serif`, wide = (r, s) => { c.font = font(r); return c.measureText(s).width; }, high = rows.map((r) => S * r.size * (r.hindi ? 1.5 : 1.16)), W = Math.max(...rows.map((r) => wide(r, r.text))) + PAD * 2, H = high.reduce((a, b) => a + b, 0) + PAD * 1.2; canvas.width = Math.ceil(W); canvas.height = Math.ceil(H); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.lineJoin = 'round'; c.textBaseline = 'alphabetic'; c.globalCompositeOperation = 'lighter';
  let y = PAD * 0.6; const lines = rows.map((r, i) => { const base = y + high[i] * (r.hindi ? 0.74 : 0.82), x = (canvas.width - wide(r, r.text)) / 2; y += high[i]; return { r, x, base }; });
  for (const pass of ['edge', 'letter', 'key']) for (const { r, x, base } of lines) { c.font = font(r); const fat = S * r.size * (r.hindi ? 0.042 : 0.0); if (pass === 'edge') { c.strokeStyle = c.fillStyle = '#f00'; c.lineWidth = fat + S * (r.hindi ? 0.115 : 0.085); c.strokeText(r.text, x, base); c.fillText(r.text, x, base); } else if (pass === 'letter') { c.strokeStyle = c.fillStyle = '#0f0'; c.lineWidth = Math.max(0.5, fat); c.fillText(r.text, x, base); if (fat) c.strokeText(r.text, x, base); } else for (const [a, k, n] of r.keys ?? []) { const from = x + wide(r, a), to = from + wide(r, k); c.fillStyle = `rgb(0,0,${85 * n})`; c.fillRect(from - 2, base - S * r.size * 1.2, to - from + 4, S * r.size * 1.6); } }
  map.needsUpdate = true; const base = new THREE.PlaneGeometry(canvas.width * metre / S, canvas.height * metre / S), g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'uv']) g.setAttribute(k, base.getAttribute(k)); g.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1)), 1)); g.instanceCount = LAYERS;
  const u = { map: { value: map }, seen: { value: 1 }, gold: { value: 0 }, deep: { value: deep } }, mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'attribute float layer; varying vec2 vUv; varying float vLayer; uniform float deep; void main() { vUv = uv; vLayer = layer; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, (layer - 1.0) * deep), 1.0); }',
    fragmentShader: `precision highp float; uniform sampler2D map; uniform float seen; uniform float gold; varying vec2 vUv; varying float vLayer;
void main() { vec3 m = texture2D(map, vUv).rgb; float letter = smoothstep(0.35, 0.65, m.g), edge = smoothstep(0.35, 0.65, m.r), n = floor(m.b * 3.0 + 0.5), key = step(0.5, n) * clamp(gold - n + 1.0, 0.0, 1.0); bool top = vLayer > 0.99; vec3 deep0 = vec3(0.215, 0.0130, 0.0075), sun = vec3(0.92, 0.046, 0.003), side = vec3(0.070, 0.0055, 0.0040), cream = vec3(1.0, 0.89, 0.70), c; float a;
  if (vLayer < 0.3) { a = edge; c = cream * mix(0.90, 1.0, vUv.y); } else { a = letter; c = top ? mix(deep0, sun, key) * mix(0.80, 1.15, vUv.y) : mix(side, vec3(0.30, 0.022, 0.004), key); }
  // The upper left edge of each letter catches the lamp.
  if (top) { float l = letter - smoothstep(0.35, 0.65, texture2D(map, vUv + vec2(-0.7, 0.9) / vec2(textureSize(map, 0)) * 4.0).g); c = mix(c, c * 1.9 + vec3(0.05, 0.012, 0.006), 0.55 * clamp(l, 0.0, 1.0)); }
  gl_FragColor = vec4(c, a * seen);
  #include <colorspace_fragment>
}` })); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.userData = { castShadow: false, receiveShadow: false }; return { mesh, u, map, wide: canvas.width * metre / S, high: canvas.height * metre / S };
}
/** It swells up, a little too far, and settles. */
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);

export class Words {
  /** `list` of the steps: `word` and `small`, `words3`: [[hindi, english], …]; `lines`: { said, key words }. */
  constructor(set, list) {
    this.set = set; this.all = new Map(); this.lines = new Map(); this.made = letters().then(() => { if (this.gone) return; const put = (hindi, small) => { if (this.all.has(hindi)) return; const p = plate([{ text: hindi, size: 1, hindi: true }, { text: small, size: 0.45 }], hindi.length > 9 ? 0.42 : 0.47, 0.030); p.mesh.visible = false; set.add(p.mesh); this.all.set(hindi, p); };
      for (const s of list) { for (const l of s.written ?? []) if (!this.lines.has(l.rows.join())) { const p = plate(l.rows.map((text) => ({ text, size: 1, hindi: true, keys: l.keys.flatMap(([key], n) => (text.includes(key) ? [[text.slice(0, text.indexOf(key)), key, n + 1]] : [])) })), 0.245, 0.022); p.mesh.visible = false; set.add(p.mesh); this.lines.set(l.rows.join(), p); } if (s.word) put(s.word, s.small); for (const [h, e] of s.words3 ?? []) put(h, e); } });
  }
  begin() { for (const p of [...this.all.values(), ...this.lines.values()]) p.mesh.visible = false; }
  /** The great word since second `from`; `gone` 0 to 1: how far it has left again; `at`: [x, y, z, size, turn]. */
  say(word, from, t, gone, at, clock) { const p = this.all.get(word), k = 1 - gone, s = pop(clamp01((t - from) / 0.42)); if (!p || t < from || k < 0.02 || s < 0.2) return; // Smaller it would only be a speck.
    p.mesh.visible = true; p.mesh.position.set(at[0], at[1] + 0.008 * Math.sin(clock * 0.9) + 0.1 * smooth(gone), at[2]); p.mesh.scale.setScalar(Math.max(0.001, s * (at[3] ?? 1))); p.mesh.rotation.y = at[4] ?? 0; p.u.seen.value = k; }
  /** A written line of the song, two short rows, each of its `keys` in bright red orange from its own second on. */
  sing(l, t, at, clock) { const p = this.lines.get(l.rows.join()), k = 1 - smooth((t - l.to) / 0.16), s = pop(clamp01((t - l.from) / 0.30)); if (!p || t < l.from || k < 0.02 || s < 0.2) return; p.mesh.visible = true; p.mesh.position.set(at[0], at[1] + 0.008 * Math.sin(clock * 0.9), at[2]); p.mesh.scale.setScalar(s * (at[3] ?? 1)); p.mesh.rotation.y = 0; p.u.seen.value = k; p.u.gold.value = l.keys.reduce((n, [, at0]) => n + smooth((t - at0) / 0.15), 0); }
  remove() { this.gone = true; for (const p of [...this.all.values(), ...this.lines.values()]) p.map.dispose(); }
}
