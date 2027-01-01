/**
 * The five rounds of "Anusvar and Chandrabindu" (munder.js). In three of them the word has lost its mark again and stands dull in the niche: "Dot or moon dot?", two cards; the right
 * mark flies from its card to the word and the thing wakes. In two: "Which word has the moon dot?", two words with a photograph of the thing (tools/build/munder-cards.js).
 *
 * A word is always written whole by the browser, a mark is cut out of that writing: nothing is put together by hand. A wrong card shakes its head and steps back, the round stays
 * open; after a while the right one answers by itself. Every right answer lights one of the five lamps, for good. What is remembered: which cards were chosen, and when; the rest
 * is a pure sum of the lesson's clock. All sentences come from ROUNDS in tools/build/anusvar.js. Registers nothing.
 */
import { softBox } from './finish-kit.js';
import { ROW } from './munder-diye.js';
import { letters, plate } from './munder-naam.js';
import { after, clamp01, during, mix, picture, quiet, smooth } from './munder-stuff.js';

export const RISE = 0.55, BY_ITSELF = 4.5;
/** After the right answer: when the mark leaves its card, and when it has settled. */
export const FLY = 0.15, SETTLES = 1.35;
const SIZE = { mark: [0.60, 0.50], word: [1.50, 1.72] }, PX = { mark: 640, word: 392 }, HINDI = (px) => `${px}px "JaduHindi", sans-serif`, PHOTO = ['angoor', 'patang', 'bandar', 'chaand', 'oont', 'saanp', 'shankh'];
/** Where the two cards stand: the marks under the niche, the words before it, or left and right of the two people (`apart`). In a headset: farther, smaller. */
const PLACE = { flat: { mark: [[-0.30, 0.468, -1.62, 0.97], [0.42, 0.468, -1.62, 0.97]], word: [[-0.60, 1.60, -1.9, 0.73], [0.51, 1.60, -1.9, 0.73]], apart: [[-2.02, 1.52, -2.2, 1], [2.10, 1.52, -2.2, 1]] }, worn: { mark: [[-0.33, 0.44, -2.05, 1.12], [0.47, 0.44, -2.05, 1.12]], word: [[-0.44, 1.52, -2.5, 0.68], [0.68, 1.52, -2.5, 0.68]], apart: [[-1.22, 1.30, -2.4, 0.66], [1.36, 1.30, -2.4, 0.66]] } };
export const cellOf = (name) => { const k = PHOTO.indexOf(name); return [k % 4, Math.floor(k / 4)]; };
/** The mark alone, out of the browser's own writing of अं or अँ: a sheet with its picture and how large it is (em). */
const marks = new Map();
export function markOf(kind, hue) {
  const key = `${kind}${hue}`; if (marks.has(key)) return marks.get(key); const E = 900, W = 1150, H = 1100, draw = (text) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.font = HINDI(E); x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.fillText(text, 100, 1000); return x.getImageData(0, 0, W, H).data; }, a = draw(kind === 'moon' ? 'अँ' : 'अं'), b = draw('अ'); let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) if (a[(y * W + x) * 4 + 3] - b[(y * W + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const w = x1 - x0 + 5, h = y1 - y0 + 5, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h), n = Number.parseInt(hue.slice(1), 16); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const o = ((y + y0 - 2) * W + x + x0 - 2) * 4 + 3, q = (y * w + x) * 4; img.data.set([n >> 16, (n >> 8) & 255, n & 255, Math.max(0, a[o] - b[o])], q); } g.putImageData(img, 0, 0); const out = { canvas: c, w, h, em: E }; marks.set(key, out); return out;
}
const round = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

export class Khel {
  constructor(el, play) {
    this.el = el; this.play = play; this.group = new THREE.Group(); play.folk.add(this.group); this.cards = []; this.picks = []; this.right = Infinity; this.long = 0; this.step = null; this.plates = new Map(); this.number = -1; this.sounds = []; this.photos = picture('munder_photos.webp'); this.wood = new THREE.MeshStandardMaterial({ color: '#9a5a33', roughness: 0.75, envMapIntensity: 0.3 }); this.boards = Object.fromEntries(Object.entries(SIZE).map(([k, [w, h]]) => [k, [softBox(w, h, 0.05, 0.02), new THREE.PlaneGeometry(w - 0.045, h - 0.045)]]));
    for (const i of [0, 1]) { const group = new THREE.Group(), parts = {}; group.visible = false; this.group.add(group); for (const k of ['mark', 'word']) { const [w, h] = SIZE[k], canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); canvas.width = Math.round((w - 0.045) * PX[k]); canvas.height = Math.round((h - 0.045) * PX[k]); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const board = quiet(new THREE.Mesh(this.boards[k][0], this.wood)), face = quiet(new THREE.Mesh(this.boards[k][1], new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false }))); face.position.z = 0.0265; board.visible = face.visible = false; group.add(board, face); parts[k] = { board, face, canvas, map, says: '' }; } const card = { i, group, parts, warm: 0, over: new Set() }; card.hit = this.target(card); this.cards.push(card); }
  }
  target(card) {
    const box = document.createElement('a-entity'), only = () => { const m = box.getObject3D('mesh'); if (!m || m.userData.only) return; const ray0 = m.raycast; m.raycast = (ray, hits) => { if (this.open(card.i)) ray0.call(m, ray, hits); }; m.userData.only = true; m.castShadow = m.receiveShadow = false; m.visible = false; };
    box.setAttribute('geometry', { primitive: 'box', width: 1, height: 1, depth: 0.06 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i; box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Which step, and when in it. A new step, or the same one from its beginning: nothing is chosen. */
  see(i, step, t, lang) {
    if (i !== this.number || t < this.last - 0.5) { this.picks = []; this.rang = false; this.hush(); } this.number = i; this.last = t; this.lang = lang; this.step = step; const g = step.game; this.game = g ?? null; this.yours = step.asks ?? Infinity; this.long = step.length; this.picks = this.picks.filter((p) => p.at <= t + 0.01); const w = this.picks.find((p) => p.right); this.won = w ?? null; this.right = g ? w?.at ?? step.length - BY_ITSELF : Infinity;
  }
  /** While the child is asked, nothing else answers. */
  get playing() { return Boolean(this.game) && this.last > this.yours - 0.3 && this.last < this.right + 0.4; }
  open(i) { return Boolean(this.game) && this.last > this.yours + RISE + 0.35 && this.last < this.right && !this.picks.some((p) => p.i === i); }
  choose(i) { if (!this.open(i)) return; this.picks.push({ i, at: this.last, right: i === this.game.right }); if (i === this.game.right) { this.won = this.picks.at(-1); this.right = this.last; } }
  /** Where the card of the mark that flies stands. */
  from() { const p = this.cards[this.game?.right ?? 0].group.position; return [p.x, p.y, p.z + 0.06]; }
  place(i) { const P = PLACE[this.play.worn() ? 'worn' : 'flat'], k = this.game.kind === 'mark' ? 'mark' : this.game.apart ? 'apart' : 'word'; return P[k][i]; }
  middle() { if (!this.game) return null; const a = this.place(0), b = this.place(1); return [0, 1, 2].map((q) => (a[q] + b[q]) / 2); }

  show(t, sec, clock) {
    const G = this.game, E = this.yours, W = this.right; for (const c of this.cards) {
      if (!G || t < E) { c.group.visible = false; continue; } const mine = c.i === G.right, miss = this.picks.find((p) => p.i === c.i && !p.right)?.at ?? Infinity, sink = after(t, miss, 0.45), k = clamp01((t - E - RISE + 0.35 - c.i * 0.12) / 0.5), up = k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, leave = G.kind === 'mark' ? after(t, mine ? W + 0.5 : W, 0.4) : mine ? 0 : after(t, W, 0.5) * 0.45, out = after(t, this.long - 0.35, 0.3), size = up * (1 - (G.kind === 'mark' ? leave : leave * 0.5)) * (1 - out); c.warm += ((c.over.size && this.open(c.i) ? 1 : 0) - c.warm) * Math.min(1, sec * 11);
      const [x, y, z, s] = this.place(c.i), shake = sink > 0 ? 0.32 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.4) : 0, joy = mine ? during(t, W, W + 1.2, 0.2) : 0; c.group.visible = size > 0.02; c.group.position.set(x, y - 0.12 * (1 - clamp01(up)) - 0.03 * sink + 0.006 * Math.sin(clock * 1.7 + c.i), z - 0.10 * sink); c.group.rotation.set(0, shake + (this.play.worn() ? -x * 0.22 : 0), 0); c.group.scale.setScalar(Math.max(0.001, s * size * (1 - 0.12 * sink) * (1 + 0.05 * c.warm + 0.05 * joy)));
      for (const [kind, p] of Object.entries(c.parts)) { const on = kind === G.kind; p.board.visible = p.face.visible = on; if (!on) continue; const dim = Math.max(sink * 0.55, G.kind === 'word' && !mine ? 0.55 * after(t, W, 0.4) : 0), v = mix(1, 0.52, dim); p.face.material.color.setRGB(v, v, v); const says = JSON.stringify(G.cards[c.i]); if (p.says !== says && letters('hi').done && this.photos.userData.ready) { this.draw(kind, p, G.cards[c.i]); p.says = says; } }
      const [w, h] = SIZE[G.kind], H = c.hit.object3D; H.position.copy(c.group.getWorldPosition(this.v ??= new THREE.Vector3())); H.scale.set(w * s, h * s, 1);
    }
    this.line(t); if (G && t > W && !this.rang) { this.rang = true; if (t - W < 0.5) this.chime(Boolean(this.won)); }
  }
  draw(kind, p, says) {
    const c = p.canvas.getContext('2d'), W = p.canvas.width, H = p.canvas.height; c.fillStyle = kind === 'mark' ? '#141f5c' : '#f0dcb2'; c.fillRect(0, 0, W, H);
    if (kind === 'mark') { const m = markOf(says, says === 'moon' ? '#f6deb0' : '#fbeed2'), k = says === 'moon' ? 1.05 : 1.42, w = m.w * k, h = m.h * k; c.imageSmoothingQuality = 'high'; c.drawImage(m.canvas, (W - w) / 2, (H - h) / 2, w, h); }
    else { const [word, name] = says, M = 14, ph = Math.round(H * 0.455), [cx, cy] = cellOf(name), w = W - M * 2, sh = (384 * ph) / w; c.save(); round(c, M, M, w, ph, 18); c.clip(); c.drawImage(this.photos.image, cx * 384, cy * 320 + (320 - sh) * 0.45, 384, sh, M, M, w, ph); c.restore(); let px = 420; c.font = HINDI(px); px *= Math.min(1, (W - 34) / c.measureText(word).width); c.font = HINDI(px); { const b = c.measureText(word); px *= Math.min(1, (H - ph - M - 34) / (b.actualBoundingBoxAscent + b.actualBoundingBoxDescent)); } c.font = HINDI(px); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#7a1c14'; const b = c.measureText(word), high = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent, wide = b.actualBoundingBoxLeft + b.actualBoundingBoxRight, y = ph + M + (H - ph - M - high) / 2 + b.actualBoundingBoxAscent; c.fillText(word, (W - wide) / 2 + b.actualBoundingBoxLeft, y); this.em = px / PX.word; }
    p.map.dispose(); p.map.needsUpdate = true;
  }
  /** The question, in the place of the English name under the niche; what is said to an answer. */
  line(t) {
    for (const m of this.plates.values()) m.visible = false; const G = this.game; if (!G || t < this.yours + 0.1) return; const wrong = this.picks.filter((p) => !p.right).at(-1)?.at ?? -Infinity, [key, from] = t >= this.right ? ['yes', this.right + 0.1] : t < wrong + 2 ? ['wrong', wrong] : ['ask', Math.max(this.yours + 0.1, wrong + 2)], text = G[key][this.lang] ?? G[key].en, id = `${this.lang}:${text}`; if (!this.plates.has(id)) { const m = plate(text, 0.165, this.lang === 'en' ? false : this.lang === 'or' ? 'or' : true); this.plates.set(id, m); this.group.add(m); } const m = this.plates.get(id); if (!m.userData.drawn) return; const k = clamp01((t - from) / 0.35), s = 0.7 + 0.3 * smooth(k), [w, h] = m.userData.size, most = Math.min(1, (G.apart ? (this.play.worn() ? 3.3 : 2.75) : G.kind === 'word' ? 2.3 : 2.7) / w), out = after(t, this.long - 0.35, 0.3); m.visible = k > 0; m.position.set(...(G.apart ? [0.15, 2.42, -3.0] : [G.kind === 'word' ? (this.play.worn() ? 0.10 : 0.26) : 0.15, 0.638, -3.12])); m.scale.set(w * most * s, h * most * s, 1); m.material.opacity = Math.min(1, k * 1.5) * (1 - out);
  }
  /** The five lamps: those of the rounds that are over, and this one's when it is won. */
  lamps(i, t) { return this.play.rounds.map((n) => (i > n ? 1 : i === n ? after(t, this.right + 1.15, 0.5) : 0)); }
  /** A small light goes from the right card to its lamp: [place, how strong]. */
  spark(t) { const G = this.game; if (!G) return null; const k = (t - this.right - 0.35) / 0.85; if (k <= 0 || k >= 1) return null; const a = this.from(), n = this.play.rounds.indexOf(this.number), b = [ROW[n][0], ROW[n][1] + 0.12, ROW[n][2]], e = smooth(k); return [[mix(a[0], b[0], e), mix(a[1] - 0.3, b[1], e) - 0.0, mix(a[2], b[2], e)], Math.sin(Math.PI * k)]; }
  chime(big) { try { const s = THREE.AudioContext.getContext(); if (s.state !== 'running') return; const v = Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1), out = s.createGain(); out.gain.value = 0.10 * v * (big ? 1 : 0.6); out.connect(s.destination); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { const o = s.createOscillator(), g = s.createGain(), at = s.currentTime + 0.02 + i * 0.1; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.8, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, at + 1.0); o.connect(g); g.connect(out); o.start(at); o.stop(at + 1.05); this.sounds.push(o); }); } catch { /* without the sound there is still the light */ } }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; }
  remove() { this.hush(); for (const c of this.cards) { c.hit.remove(); for (const p of Object.values(c.parts)) { p.map.dispose(); p.face.material.dispose(); } } for (const l of Object.values(this.boards)) l.forEach((g) => g.dispose()); this.wood.dispose(); this.photos.dispose(); for (const m of this.plates.values()) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } this.group.removeFromParent(); }
}
