/**
 * The words of "This and that" (kinara.js): THIS and THESE always at one place near us, large and warm; THAT and THOSE always at one place far out, blue. Large letters with a thin cream edge and a dark
 * side below, so that they stand like things; under them, small, the same word as the voice says it in Hindi, Marathi or Odia (in English nothing), set by the browser's own shaper. Plain colours only, no gradient (Safari). (shabd: word.) Registers nothing.
 */
import { clamp01 } from './kinara-stuff.js';

const WARM = ['#e2481d', '#8f2410'], COOL = ['#1c62c4', '#0d3474'], INK = '#3d2413', CREAM = '#fff8e8', LATIN = '800 $px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif';
const FONT = { hi: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['KinaraOdia', 'NotoSansOriya-Regular.ttf'] }, faces = {};
/** The letters of a language: true when they are there. */
const letters = (lang) => { if (!FONT[lang]) return true; const [name, file] = FONT[lang], f = (faces[name] ??= { ready: false }); if (!f.asked) { f.asked = true; new FontFace(name, `url(lib/fonts/${file})`).load().then((x) => { document.fonts.add(x); }).catch((e) => console.error('[kinara] could not load the letters', e)).finally(() => { f.ready = true; }); } return f.ready; };
export const WORDS = { this: ['THIS', false], these: ['THESE', false], that: ['THAT', true], those: ['THOSE', true] };
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2);
/** One word with the small one under it, drawn anew when the language changes: 1 unit is as high as its large letters. */
function plate([text, far]) {
  const S = 220, H = 120, PAD = 44, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 8; mesh.visible = false; const [hue, deep] = far ? COOL : WARM;
  mesh.userData.draw = (lang, own) => { if (mesh.userData.drawn === lang || !letters(lang)) return; const c = canvas.getContext('2d'), big = LATIN.replace('$', S), small = (h) => `${h}px "${FONT[lang]?.[0]}", sans-serif`; c.font = big; const wide = c.measureText(text).width; canvas.width = Math.ceil(wide + PAD * 2); canvas.height = Math.ceil(S * 0.72 + PAD * 2 + H * 1.16); c.lineJoin = c.lineCap = 'round'; const base = PAD * 0.8 + S * 0.72, draw = (x, y, t, font, fill, line) => { c.font = font; c.strokeStyle = c.fillStyle = fill; c.lineWidth = line; if (line) c.strokeText(t, x, y); c.fillText(t, x, y); };
    for (const k of [0, 5, 10]) draw(PAD + k * 0.3, base + k, text, big, CREAM, 30); for (let k = 10; k > 0; k -= 1) draw(PAD + k * 0.3, base + k, text, big, deep, 4); draw(PAD, base, text, big, hue, 3); if (own) { c.font = small(H); const px = H * Math.min(1, (wide * 0.94) / c.measureText(own).width); c.font = small(px); const ow = c.measureText(own).width, /* a long one begins at the left, clear of what stands beside it */ hx = PAD + (!far && ow > wide * 0.42 ? 0 : (wide - ow) / 2), hy = base + H * 1.08; draw(hx, hy, own, small(px), CREAM, 24); draw(hx, hy, own, small(px), INK, 4); } map.dispose(); map.needsUpdate = true; const m = 1 / (S * 0.72); mesh.userData.size = [canvas.width * m, canvas.height * m, wide * m]; mesh.userData.down = (canvas.height / 2 - (PAD * 0.8 + S * 0.36)) * m; mesh.userData.drawn = lang; }; return mesh;
}
export class Shabd {
  /** `tongue`: the small words, by word and language. */
  constructor(on, tongue) { this.tongue = tongue; this.all = Object.fromEntries(Object.entries(WORDS).map(([k, w]) => { const m = plate(w); on.add(m); return [k, m]; })); }
  speak(lang) { for (const [k, m] of Object.entries(this.all)) m.userData.draw(lang, this.tongue[k][lang]); }
  get done() { return Object.values(this.all).every((m) => m.userData.drawn); }
  /** `list`: { key, at: middle of the large letters, tall, k: how far it has come (0 to 1), lit: how far it swells }. */
  say(list, eye) { for (const m of Object.values(this.all)) m.visible = false; for (const { key, at, tall, k = 1, lit = 0 } of list) { const m = this.all[key]; if (!m.userData.drawn || k <= 0.01) continue; const s = tall * (0.5 + 0.5 * pop(clamp01(k))) * (1 + 0.09 * lit), [w, h] = m.userData.size; m.visible = true; m.scale.set(w * s, h * s, 1); m.position.set(at[0], at[1] - m.userData.down * s, at[2]); m.rotation.set(0, eye ? Math.atan2(eye[0] - at[0], eye[2] - at[2]) : 0, 0); m.material.opacity = clamp01(k * 1.8); } }
  remove() { for (const m of Object.values(this.all)) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }
}
