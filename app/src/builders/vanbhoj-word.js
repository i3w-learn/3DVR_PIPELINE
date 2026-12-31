/**
 * The words of "Describing words" (vanbhoj.js). Every word DOES what it says: BIG grows, SMALL shrinks, TALL stretches up, RED fills with red, HOT steams,
 * COLD gets rime, SOFT gives way, HARD rings and stays, HAPPY hops. Always at one place on calm sky: large in English on a thin cream edge, the Hindi word
 * small under it, set by the browser's own shaper. Plain colours only, no gradient (Safari).
 */
import { clamp01, mix, quiet, smooth, some } from './vanbhoj-stuff.js';

const INK = '#4a2211', CREAM = '#fff6e0', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif', HINDI = '$px "JaduHindi", sans-serif'; let face = null;
/** Each word's own colour and its darker side; only RED is red. */
const HUES = { RED: ['#d3161b', '#7c0c10'], HOT: ['#d1580c', '#7e3206'], COLD: ['#1f79bd', '#0f4673'], HAPPY: ['#c98a00', '#7a5200'], SOFT: ['#8a5aa8', '#54336b'], HARD: ['#5b626e', '#333842'] }, OWN = ['#1c6a43', '#0d3d26'];
const letters = () => (face ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[vanbhoj] could not load the Hindi letters', e)));
const pop = (t, over) => { const k = clamp01(t / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** `tall`: how high a letter is, in metres. The plate stands with its foot at 0. `fill`: how far from below its colour has come. */
function plate(text, tall, [hue, deep], { hindi = false, order = 7 } = {}) {
  const S = hindi ? 132 : 180, PAD = 48, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const u = { fill: { value: 1.2 }, wave: { value: 0 } }, m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }), mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), m));
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float fill; uniform float wave;').replace('#include <map_fragment>', '#include <map_fragment>\nif (fill < 1.1) diffuseColor.a *= smoothstep(0.012, -0.012, vMapUv.y - fill - 0.018 * sin(vMapUv.x * 26.0 + wave * 7.0));'); }; m.customProgramCacheKey = () => 'vanbhoj-word'; mesh.userData.u = u; mesh.renderOrder = order; mesh.visible = false; mesh.frustumCulled = false;
  letters().then(() => { const c = canvas.getContext('2d'), font = (hindi ? HINDI : LATIN).replace('$', S); c.font = font; const w = Math.ceil(c.measureText(text).width); canvas.width = w + PAD * 2; canvas.height = Math.ceil(S * (hindi ? 1.55 : 1.06)) + PAD; c.font = font; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const y = PAD * 0.5 + S * (hindi ? 1.06 : 0.86), put = (dx, dy, col, line) => { c.strokeStyle = c.fillStyle = col; c.lineWidth = line; if (line) c.strokeText(text, PAD + dx, y + dy); c.fillText(text, PAD + dx, y + dy); };
    if (hindi) { put(0, 0, CREAM, 24); put(0, 0, INK, 5); } else { for (const k of [0, 5, 10]) put(k * 0.3, k, CREAM, 30); for (let k = 8; k > 0; k -= 1) put(k * 0.3, k, deep, 7); put(0, 0, hue, 4); } map.dispose(); map.needsUpdate = true; const q = tall / (S * (hindi ? 0.64 : 0.72)); mesh.userData.wide = canvas.width * q; mesh.userData.high = canvas.height * q; mesh.scale.set(canvas.width * q, canvas.height * q, 1); { /* from where to where there is ink */ const d = c.getImageData(0, 0, canvas.width, canvas.height).data, w0 = canvas.width, h0 = canvas.height, has = (j) => { for (let x = 0; x < w0; x += 3) if (d[(j * w0 + x) * 4 + 3] > 40) return true; return false; }; let a = 0, b = h0 - 1; while (a < h0 && !has(a)) a += 1; while (b > a && !has(b)) b -= 1; let l = 0; const col = (x) => { for (let j = 0; j < h0; j += 3) if (d[(j * w0 + x) * 4 + 3] > 40) return true; return false; }; while (l < w0 && !col(l)) l += 1; Object.assign(mesh.userData, { over: a * q, under: (h0 - 1 - b) * q, side: l * q }); } mesh.userData.drawn = true; }); return mesh;
}
export class Shabd {
  /** `spots`: small lights in front of the words, `bhaap`: steam. */
  constructor(on, steps) { this.on = on; this.all = steps.map(({ word, hindi }) => { const group = new THREE.Group(), a = plate(word, 0.2, HUES[word] ?? OWN), b = plate(hindi, 0.2, OWN, { hindi: true }), pale = word === 'RED' ? plate(word, 0.2, ['#e9ddc4', '#a8977c'], { order: 6 }) : null; group.add(a, b); if (pale) group.add(pale); group.visible = false; on.add(group); return { word, group, a, b, pale }; }); }
  get done() { return this.all.every((w) => w.a.userData.drawn && w.b.userData.drawn); }
  begin() { for (const w of this.all) w.group.visible = false; this.at = null; }
  /**
   * Word `i`, from second `from` on. `place`: [left edge, top, z, how wide it may be]. `act`: seconds since its act began last (it may be done again). `gone`: 0 to 1.
   * Gives back where it stands, for steam and sparks: { x, y, z, w, h }.
   */
  say(i, from, t, gone, [left, top, z, room], clock, act = t - from) {
    const w = this.all[i], k = 1 - gone; if (!w || t < from || k < 0.02 || !w.a.userData.drawn) return null; const s = pop(t - from, 0.4), q = smooth((t - from - 0.25) / 0.3), { a, b, pale } = w, A = a.userData, B = b.userData, e = act; let sx = 1, sy = 1, hop = 0, shake = 0; const fit = Math.min(1, room / A.wide);
    let sb = 1.2; if (w.word === 'BIG') { /* it grows until it fills the free sky, stands there, and settles */ const g = smooth(e / 0.95) * (1 - smooth((e - 2.3) / 0.8)); sx = sy = mix(e < 1.6 ? 0.6 : 1.35, Math.min(2.7, room * 1.1 / (A.wide * fit)), g) + 0.05 * Math.sin(Math.min(e, 3) * 9) * Math.exp(-e * 1.6); sb = mix(e < 1.6 ? 0.6 : 1.35, 1.2, g); } else if (w.word === 'SMALL') { sx = sy = mix(1.45, 0.6, smooth((e - 0.1) / 1.0)); sb = mix(1.45, 1.0, smooth((e - 0.1) / 1.0)); } else if (w.word === 'TALL') { const g = smooth(e / 1.2) * (1 - 0.5 * smooth((e - 2.6) / 0.8)); sy = mix(0.75, 2.35, g) + 0.07 * Math.sin(e * 8) * Math.exp(-e * 1.3); sx = mix(1.25, 1.1, g); }
    else if (w.word === 'SOFT') { const p = Math.sin(Math.PI * clamp01(e / 1.5)) ** 1.5, r = Math.sin(e * 6) * Math.exp(-e * 0.9) * 0.05; sx = 1.15 + 0.22 * p; sy = 1.15 - 0.5 * p + r; } else if (w.word === 'HARD') { shake = 0.012 * Math.sin(e * 62) * Math.exp(-e * 5); sx = sy = 1.15; } else if (w.word === 'HAPPY') { hop = 0.1 * Math.abs(Math.sin(e * 5.2)) * (0.35 + 0.65 * Math.exp(-e * 0.5)); sx = sy = 1.1; sy *= 1 + 0.12 * Math.cos(e * 10.4) * Math.exp(-e * 0.6); } else if (i % 10) sx = sy = 1.2;
    const S = fit * (0.6 + 0.4 * s), W = A.wide * S * sx, Hh = A.high * S * sy; w.group.visible = true; w.group.position.set(left + shake, top, z); w.group.scale.setScalar(1); a.scale.set(W, Hh, 1); a.position.set(W / 2, -Hh + hop, 0); a.visible = s > 0.02; a.material.opacity = Math.min(1, s * 1.6) * k;
    if (pale) { pale.scale.copy(a.scale); pale.position.copy(a.position); pale.visible = a.visible; pale.material.opacity = a.material.opacity; a.userData.u.fill.value = mix(0.05, 1.05, smooth((e - 0.12) / 1.0)); a.userData.u.wave.value = clock; }
    /* the Hindi word: letters as large as the English ones, its ink 0.1 under theirs, the left edges in one line */ const more = Math.min(sb, room / B.wide) * (i % 10 ? 1 : Math.min(1, room / B.wide, room / A.wide * 1.0)) * (0.6 + 0.4 * smooth(q)); b.visible = q > 0.01; b.scale.set(B.wide * more, B.high * more, 1); b.position.set((B.wide * more) / 2 + A.side * S * sx - B.side * more, -(Hh - A.under * S * sy) - 0.1 + B.over * more - B.high * more, 0); b.material.opacity = q * k; return (this.at = { word: w.word, x: left + W / 2, y: top - Hh / 2, z, w: W, h: Hh, k, e, i });
  }
  remove() { for (const w of this.all) for (const m of [w.a, w.b, w.pale]) if (m) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
/** What goes round a word: rime and glitter for COLD, sparks for HARD; `add` puts one small light. */
export function round(at, add, clock) {
  if (!at) return; const { word, x, y, z, w, h, k, e } = at, spot = (i) => [x + (some(i, 3) - 0.5) * w * 0.86, y + (some(i, 4) - 0.5) * h * 0.62, z + 0.02];
  if (word === 'COLD') for (let i = 0; i < 16; i += 1) { const g = smooth((e - i * 0.05) / 0.3) * k, r = 0.05 + 0.035 * some(i, 6); add(spot(i), [r, r], [0.92, 0.98, 1, g * (0.5 + 0.5 * Math.sin(clock * 3 + i * 2.4))]); }
  if (word === 'HARD') for (let i = 0; i < 10; i += 1) { const a = (i / 10) * 6.283, q = clamp01(e / 0.5), r = 0.5 + 0.35 * q; add([x + Math.cos(a) * w * r, y + Math.sin(a) * h * r * 0.8, z], [0.05, 0.05], [1, 0.96, 0.8, (1 - q) * k]); }
}
