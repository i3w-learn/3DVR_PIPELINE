/**
 * The questions of "Many kinds of houses" (basera.js), and the five windows of the lantern that light when they are answered.
 *
 * After some of the acts one small thing is asked and three things come up on the calm side of the picture: each a picture cut free with one short word under
 * it on a cream card, so that a child who cannot read can play. The right one grows and shines, and its light flies into the lantern; one that does not fit only shakes its head,
 * grows pale and steps back. Nobody has to play: the right one lights by itself.
 *
 * ONE thing is remembered: which were chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum
 * of the second and those choices, so a pause holds the game and a step gone back to starts again. Each device plays for itself.
 *
 * Every sentence comes from GAME in tools/build/housetypes.js; they are written, never spoken. The pictures are one sheet (textures/basera_cards.webp,
 * tools/build/basera-cards.js). Letters are drawn in plain colour, never with a gradient (Safari). Registers nothing.
 */
import { after, clamp01, during, mix, picture, quiet, smooth, some } from './basera-stuff.js';
import { glowStar, softDot, sprites } from './finish-kit.js';

/** How long before the end of a step the right one lights by itself; when the three rise, and when they can be chosen, after the question began. */
const BY_ITSELF = 4.5, RISE = 0.7, OPEN = 1.35, INK = '#4a2211', CREAM = '#fff6e0', FIRE = ['#ffa410', '#ffc83a', '#ffd76a', '#ff9a3c', '#ffe7a0', '#ffb84d'];
/** The row: how deep, how high its middle: low, so that door and windows of the house they ask about stay in sight above them; the sides of a picture and of its word, in metres; where the question stands above it. */
const DEEP = -1.9, SIDE = 0.5, LABEL = 0.31, CARD = [0.7, 0.89], SHEET = [5, 3];
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; }, faces = {}, FONT = { hi: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['JaduOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) { const [name, file] = FONT[lang] ?? []; if (!name) return null; return (faces[name] ??= { ready: false, load: new FontFace(name, `url(lib/fonts/${file})`).load().then((f) => { document.fonts.add(f); faces[name].ready = true; }).catch((e) => { faces[name].ready = true; console.error('[basera] could not load letters', e); }) }); }
function sheet(w, h, wide, tall, order) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); mesh.renderOrder = order; return { canvas, map, mesh, c: canvas.getContext('2d'), says: '' }; }
/** A text in at most `most` lines, as large as fits in w by h and never larger than `size`; lines of nearly one length. */
function fit(c, text, lang, w, h, size, most) {
  const own = FONT[lang]?.[0], words = text.split(' '), font = (px) => (own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`);
  for (let px = size; px > 10; px *= 0.95) { c.font = font(px); const step = px * (own ? 1.38 : 1.18), rows = Math.min(most, Math.floor(h / step)); if (rows < 1) continue; const long = (l) => c.measureText(l.join(' ')).width, wrap = (limit) => { const lines = [[]]; for (const word of words) { const line = lines.at(-1); if (line.length && long([...line, word]) > limit) lines.push([word]); else line.push(word); } return lines; }, full = wrap(w); if (full.length > rows || full.some((l) => long(l) > w)) continue; let best = full; for (let limit = w; limit > w * 0.3; limit *= 0.96) { const l = wrap(limit); if (l.length > full.length) break; best = l; } return { font: c.font, size: px, lines: best.map((l) => l.join(' ')), step, own }; }
  return null;
}
/** Solid letters with a broad cream edge, their middle at (x, y). */
function write(c, set, x, y, edge) { c.font = set.font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = c.lineCap = 'round'; const first = y - (set.step * (set.lines.length - 1)) / 2 + set.size * (set.own ? 0.3 : 0.35), all = (hue, line) => { c.strokeStyle = c.fillStyle = hue; c.lineWidth = line; set.lines.forEach((l, i) => { if (line) c.strokeText(l, x, first + i * set.step); c.fillText(l, x, first + i * set.step); }); }; if (edge) all(CREAM, edge); all(INK, set.own ? set.size * 0.05 : 0); }

/** A cream card with round corners, a warm edge and a soft shadow, `w` by `h` metres: it fills the middle of its own sheet. */
const BUB = [2.4, 0.55], PX = 480, PAD = 0.04; function board(c, w, h, x = 0, y = 0) { const p = PAD * PX, R = 0.07 * PX; c.save(); c.shadowColor = 'rgba(60,30,8,0.45)'; c.shadowBlur = p * 0.7; c.shadowOffsetY = p * 0.25; c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(x + p, y + p, w * PX, h * PX, R); c.fill(); c.restore(); c.lineWidth = 0.014 * PX; c.strokeStyle = '#e79a2b'; c.beginPath(); c.roundRect(x + p, y + p, w * PX, h * PX, R); c.stroke(); }

const UP = new THREE.Vector3(0, 1, 0);
export class Khel {
  /** `column()`: from where to where the calm side goes at DEEP, in the child's metres: [left, right, how high]. */
  constructor({ el, root, column }) {
    this.el = el; this.column = column; this.root = new THREE.Group(); root.add(this.root); this.number = 0; this.last = 0; this.picks = []; this.cards = []; this.sounds = []; this.fire = sprites(90, glowStar(), { glow: 0.3, order: 12 }); this.halo = sprites(12, softDot(), { glow: 0.45, order: 7 }); this.root.add(this.fire.mesh, this.halo.mesh); this.map = picture('basera_cards.webp');
    this.bubble = sheet(BUB[0] * PX, BUB[1] * PX, BUB[0], BUB[1], 11); this.bubble.mesh.visible = false; this.root.add(this.bubble.mesh);
    { const [w, h] = CARD, W = w + 2 * PAD, H = h + 2 * PAD, s = this.paper = sheet(Math.round(W * PX), Math.round(H * PX), W, H, 8); board(s.c, w, h); s.map.needsUpdate = true; }
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), face = quiet(new THREE.Mesh(new THREE.PlaneGeometry(SIDE, SIDE), new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))), text = sheet(726, 352, 0.68, 0.3297, 10); face.renderOrder = 9; face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -SIDE / 2 - LABEL / 2 + 0.01, 0.004); const back = quiet(new THREE.Mesh(this.paper.mesh.geometry, this.paper.mesh.material.clone())); back.renderOrder = 8; back.position.set(0, -LABEL / 2 + 0.01, -0.004); group.add(back, face, text.mesh); group.visible = false; this.root.add(group); const card = { i, group, back, face, text, warm: 0, over: new Set(), of: -1 }; card.hit = this.#target(card); this.cards.push(card); }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  #target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: CARD[0], height: CARD[1], depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const { raycast } = mesh; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  /** Look at the clock, before anybody is moved. */
  see(number, step, t, lang) {
    letters(lang); if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = false; for (const c of this.cards) c.over.clear(); this.hush(); }
    Object.assign(this, { number, step, lang, game: step.game?.[lang] ?? step.game?.en, last: t, yours: step.yours?.[lang] ?? step.yours?.en ?? 0, long: step.length, playing: Boolean(step.game) }); if (this.playing && !this.won && t >= this.long - BY_ITSELF) this.picks.push({ i: step.game.right, at: this.long - BY_ITSELF, right: true, alone: true });
  }
  get won() { return this.picks.find((p) => p.right) ?? null; }
  /** The second of the right choice, and of the last one that did not fit: Infinity while there is none. */
  get right() { return this.won?.at ?? Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  open(i) { const t = this.last; return this.playing && !this.won && t > this.yours + OPEN && t < this.long - BY_ITSELF && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.6; }
  choose(i) { if (this.open(i)) this.picks.push({ i, at: this.last, right: i === this.step.game.right }); }
  /** What the two people do about it: `ask` while one is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on. */
  mood(t) { if (!this.playing || t < this.yours) return null; const W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, this.yours + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.4, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }
  /** How far the window of this step is lit, 0 to 1. */
  lights(t) { return this.playing ? after(t, this.right + 1.0, 0.5) : 0; }
  get where() { const [a, b, row] = this.column(), gap = (b - a) / 3; return { row, x: (a + b) / 2, gap, size: Math.min(0.8, gap / (CARD[0] + 0.06)), wide: b - a }; }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.row, DEEP]; }

  /** `lamp`: where the lantern hangs: the light of the right one flies there. */
  show(t, dt, lamp) {
    this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; for (const c of this.cards) this.#card(c, own ? t : 0, dt); this.#talk(t);
    if (this.playing && t > W) { const [x, y, z] = this.at(this.step.game.right), big = !this.won.alone; this.burst(t - W - 0.05, [x, y, z + 0.08], big ? 40 : 28, 0.42); if (lamp) { const q = clamp01((t - W - 0.35) / 0.7); if (q > 0 && q < 1) for (let k = 0; k < 7; k += 1) { const u = smooth(Math.max(0, q - k * 0.035)), r = (0.17 - 0.017 * k) * (1 - 0.3 * q); this.fire.add(mix(x, lamp[0], u), mix(y, lamp[1], u) + 0.42 * Math.sin(Math.PI * u), mix(z + 0.08, lamp[2] + 0.1, u), r, r, FIRE[k % FIRE.length], 1 - 0.11 * k, t * 4 + k); } this.burst(t - W - 1.0, lamp, 18, 0.3); } if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime([x, y, z], big); } } this.fire.end(); this.halo.end();
  }
  #card(card, t, dt) {
    const { i, group, back, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 2.2, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 2.6, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.4, sink), x = cx, y = cy - 0.05 * sink + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.06 * sink + 0.04 * big; group.visible = clear > 0.01; group.position.set(x, y, z);
    group.rotation.set(0, sink > 0 ? 0.45 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0.05 * card.warm * Math.sin(this.last * 6)); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.06 * card.warm + 0.09 * big)); if (card.hit.object3D) { card.hit.object3D.position.set(x, y + (0.01 - LABEL * 0.5) * P.size, z); card.hit.object3D.scale.setScalar(P.size); /* turned with the picture */ const turn = this.root.parent.rotation.y; card.hit.object3D.position.applyAxisAngle(UP, turn); card.hit.object3D.rotation.y = turn; }
    if (!group.visible || !game) return; back.material.opacity = face.material.opacity = text.mesh.material.opacity = clear; const shine = Math.max(0.8 * card.warm, big) * (1 - leave); if (shine > 0.02) this.halo.add(x, y - 0.09 * P.size, z - 0.05, 1.5 * P.size, 1.75 * P.size, '#ffd45a', 0.9 * shine);
    const f = game.cards[i]; if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv, [a, b] = SHEET; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % a) + was.getX(k)) / a, 1 - (Math.floor(f / a) + 1 - was.getY(k)) / b); uv.needsUpdate = true; }
    const word = this.game.names[f], says = `${this.lang}|${word}|${game.cards}`, ink = letters(this.lang); if (text.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => { const a = fit(c, w, this.lang, canvas.width - 40, canvas.height - 24, s, 1); /* a long name goes on two lines, so that its letters stay large */ return a?.size >= 118 || !w.includes(' ') ? a : fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, Math.min(s, 122), 2) ?? a; }, least = Math.min(...game.cards.map((q) => one(this.game.names[q], 140)?.size ?? 140)), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, 0); map.needsUpdate = true; text.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, X = this.wrong, G = this.game; if (!this.playing || !G) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: Math.min(W + 3.2, this.long - 0.15) }; return t >= X && t < X + 2 ? { text: G.wrong, from: X + 0.1, to: X + 2 } : { text: G.ask, from: t >= X ? X + 2 : E + 0.4, to: Infinity }; }
  #talk(t) {
    const line = this.line(t), { mesh, c, canvas, map } = this.bubble, ink = letters(this.lang); mesh.visible = false; if (!line || (ink && !ink.ready)) return; const k = pop(t, line.from, 0.38) * (1 - after(t, line.to - 0.16, 0.16)), P = this.where; if (k <= 0.01) return;
    const says = `${this.lang}|${line.text}|${Math.round(P.wide * 20)}`; if (this.bubble.says !== says) { this.bubble.says = says; c.clearRect(0, 0, canvas.width, canvas.height); const w = Math.min(canvas.width - 150, (P.wide / BUB[0]) * canvas.width - 150), one = fit(c, line.text, this.lang, w, canvas.height - 90, 68, 1), set = one?.size > 57 ? one : fit(c, line.text, this.lang, w, canvas.height - 90, 64, 2); if (set) { c.font = set.font; const long = Math.max(...set.lines.map((l) => c.measureText(l).width)), bw = (long + 110) / PX, bh = (set.step * set.lines.length + 28) / PX, p = PAD * PX; board(c, bw, bh, (canvas.width - bw * PX) / 2 - p, canvas.height - bh * PX - 2 * p); write(c, set, canvas.width / 2, canvas.height - p - (bh * PX) / 2, 0); } map.needsUpdate = true; } mesh.visible = true; mesh.scale.setScalar(k); mesh.position.set(P.x, P.row + (0.01 - LABEL / 2 + CARD[1] / 2) * P.size + 0.03 + BUB[1] / 2, DEEP);
  }

  /** Sparkles that fly out from one place, drift up a little, and go out. */
  burst(t, [x, y, z], many, size) { if (t <= 0 || t > 2.1) return; for (let i = 0; i < many; i += 1) { const k = t / (1.25 + 0.75 * some(i, 1)); if (k >= 1) continue; const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963, q = Math.sqrt(1 - v * v), far = (0.55 + 0.8 * some(i, 2)) * size * (1 - (1 - k) ** 3), s = (0.1 + 0.1 * some(i, 3)) * size * Math.min(1, k * 9) * (1 - 0.45 * k); this.fire.add(x + Math.cos(a) * q * far * 1.25, y + v * far + 0.3 * k * k, z + Math.sin(a) * q * far * 0.4, s, s, FIRE[i % FIRE.length], (1 - k) ** 1.1 * (0.75 + 0.25 * Math.sin(t * 17 + i * 2)), t * (some(i, 4) - 0.5) * 3); } }
  /** Five soft bells going up, made here, from where the card stands. */
  chime([x, y, z], big) {
    try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener, volume = Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); out.gain.value = 0.16 * volume * (big ? 1 : 0.7); pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = x; pan.positionY.value = y; pan.positionZ.value = z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, big ? 5 : 4).forEach((note, i) => [[1, 1], [2.76, 0.22]].forEach(([over, loud]) => { const bell = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.02 + i * 0.1; bell.frequency.value = note * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, from + 1.1); bell.connect(g); g.connect(out); bell.start(from); bell.stop(from + 1.15); this.sounds.push(bell); })); this.pan = pan;
    } catch { /* A device that cannot make the sound still has the light. */ }
  }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; this.pan?.disconnect(); this.pan = null; }
  remove() { this.hush(); this.paper.mesh.geometry.dispose(); this.paper.mesh.material.dispose(); this.paper.map.dispose(); for (const c of this.cards) { c.hit.remove(); c.back.material.dispose(); c.face.geometry.dispose(); c.face.material.dispose(); } for (const s of [this.bubble, ...this.cards.map((c) => c.text)]) { s.mesh.geometry.dispose(); s.mesh.material.dispose(); s.map.dispose(); } for (const s of [this.fire, this.halo]) { s.mesh.removeFromParent(); s.dispose(); } this.map.dispose(); this.root.removeFromParent(); }
}
