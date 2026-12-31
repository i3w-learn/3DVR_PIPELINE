/**
 * The game of "Skip counting" (osara.js; khel: game). After six steps a short question is written, never spoken: "What comes after 8?", and three plates with a number come up. The bird has gone back to
 * the stone that is asked about, and the stones after it show nothing. The right plate: at once the bird jumps to the next number and sings with its wings.
 *
 * A plate that does not fit shakes its head and grows pale; the others can still be chosen. Nobody has to play: before the step is over the right one lights by itself.
 *
 * ONE thing is remembered: which plates were chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum of the second and those
 * choices. Letters are drawn on a canvas in plain colour, so that the browser shapes Hindi, Marathi and Odia. Every sentence comes from ASK in tools/build/skipcount.js. Registers nothing.
 */
import { glowStar, sprites } from './finish-kit.js';
import { F, PLACE, X, Y } from './osara-ghar.js';
import { clamp01, during, after, mix, quiet, some } from './osara-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** The plates come up, and can be chosen, so long after the turn has begun; the right one lights by itself so long before the step ends (seconds). */
const RISE = 0.55, OPEN = 1.15; export const ALONE = 3.3;
/** Where the plates are in the picture of each place: middle, how far apart, the middle of the question over them (pixels at 1280), how far off. */
const WHERE = { twos: { x: 768, y: 134, gap: 186, ask: 38, d: 1.46 }, fives: { x: 760, y: 306, gap: 184, ask: 50, d: 1.12 }, tens: { x: 764, y: 140, gap: 180, ask: 38, d: 1.10 } };
const WIDE = 164, TALL = 116, INK = '#4a2211', PAPER = '#fff3d8', DIGIT = '#c5281f', A = new THREE.Vector3();

const faces = {}, FONT = { hi: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['JaduOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) { const [name, file] = FONT[lang] ?? []; if (!name) return null; return (faces[name] ??= (() => { const f = { ready: false }; new FontFace(name, `url(lib/fonts/${file})`).load().then((x) => { document.fonts.add(x); }).catch((e) => console.error('[osara] could not load letters', e)).finally(() => { f.ready = true; }); return f; })()); }
const fontOf = (lang, px) => { const own = FONT[lang]?.[0]; return own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; };
function sheet(w, h, wide, tall, order) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); mesh.renderOrder = order; return { canvas, map, mesh, c: canvas.getContext('2d') }; }
/** A flat plate with round corners, in pixels. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return new THREE.ShapeGeometry(s, 7); };
const plain = (more = {}) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more });

export class Khel {
  /** `el`: the play's own entity; `set`: what all is laid out in. */
  constructor({ el, set }) {
    this.el = el; this.set = set; this.root = new THREE.Group(); set.add(this.root); this.number = 0; this.last = 0; this.picks = []; this.cards = []; this.sounds = []; this.playing = false; this.fire = sprites(48, glowStar(), { glow: 0.3, order: 13 }); this.root.add(this.fire.mesh); this.ask = sheet(1400, 170, 700, 85, 11); this.ask.mesh.visible = false; this.root.add(this.ask.mesh); this.ask.says = '';
    const board = round(WIDE, TALL, 22), rim = round(WIDE + 14, TALL + 14, 28), foot = round(WIDE, TALL, 22); for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), glow = quiet(new THREE.Mesh(rim, plain({ color: '#ffb92a' }))), under = quiet(new THREE.Mesh(foot, plain({ color: '#b98a52' }))), plate = quiet(new THREE.Mesh(board, plain({ color: PAPER }))), digit = sheet(420, 260, WIDE * 0.94, (WIDE * 0.94 * 260) / 420, 10); under.position.y = -7; glow.renderOrder = 8; under.renderOrder = 8.5; plate.renderOrder = 9; group.add(glow, under, plate, digit.mesh); group.visible = false; this.root.add(group); const card = { i, group, glow, under, plate, digit, warm: 0, over: new Set(), of: null }; card.hit = this.target(card); this.cards.push(card); }
    for (const l of ['hi', 'mr', 'or']) letters(l);
  }
  get ready() { return Object.values(faces).every((f) => f.ready); }
  /** A plain box nobody sees that the ray meets, there only while its plate can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: 1, height: 1, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const m = box.getObject3D('mesh'); if (!m || m.userData.only) return; const raycast = m.raycast; m.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(m, ray, hits); }; m.userData.only = true; m.castShadow = m.receiveShadow = m.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Look at the clock, before anybody is moved. */
  see(number, step, t, lang) {
    if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = false; this.cards.forEach((c) => c.over.clear()); this.hush(); } this.playing = step.game?.right !== undefined; Object.assign(this, { number, step, lang, last: t, yours: this.playing ? step.long : 1e6, itself: step.length - ALONE }); if (this.playing && !this.won && t >= this.itself) this.picks.push({ i: step.game.right, at: this.itself, right: true, alone: true });
  }
  get won() { return this.picks.find((p) => p.right) ?? null; }
  /** The second of the right choice: Infinity while there is none. */
  get right() { return this.won?.at ?? Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  open(i) { const t = this.last; return this.playing && !this.won && t > this.yours + OPEN && t < this.itself && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.12; }
  choose(i) { if (this.open(i)) this.picks.push({ i, at: this.last, right: i === this.step.game.right }); }
  /** Each frame. */
  show(t, dt) {
    this.root.visible = this.playing && t > this.yours - 0.05; for (const c of this.cards) if (!this.root.visible) c.group.visible = false; if (!this.root.visible) return; const part = this.step.part, P = WHERE[part], k = P.d / F, W = this.right; this.fire.begin(); this.cards.forEach((c) => this.card(c, t, dt, part, P, k)); this.talk(t, part, P, k);
    if (t > W) { this.burst(t - W - 0.03, [X(part, P.x + (this.step.game.right - 1) * P.gap, P.d), Y(part, P.y, P.d), -P.d + 0.03], this.won.alone ? 16 : 26, 110 * k); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(this.set.localToWorld(A.set(X(part, P.x, P.d), Y(part, P.y, P.d), -P.d)), !this.won.alone); } } this.fire.end();
  }
  card(card, t, dt, part, P, k) {
    const { i, group, glow, under, plate, digit } = card, E = this.yours, W = this.right, g = this.step.game, mine = i === g.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = clamp01((t - E - RISE - i * 0.10) / 0.45), up = pop(t, E + RISE + i * 0.10, 0.45), sink = after(t, miss, 0.45), leave = mine ? after(t, W + 1.3, 0.4) : after(t, W, 0.35), big = mine ? during(t, W, W + 1.6, 0.12, 0.3) : 0; card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9);
    const clear = Math.min(1, rise * 2.2) * (1 - leave), px = P.x + (i - 1) * P.gap, py = P.y + 6 * sink + 1.5 * Math.sin(this.last * 1.6 + i * 1.3), s = k * (0.5 + 0.5 * up) * (1 - 0.10 * sink) * (1 + 0.03 * card.warm + 0.05 * big); group.visible = clear > 0.01; group.position.set(X(part, px, P.d), Y(part, py, P.d), -P.d); /* one that does not fit shakes its head, kindly, and grows pale */ group.rotation.set(0, sink > 0 ? 0.45 * Math.sin((t - miss) * 11) * Math.exp(-(t - miss) * 2.4) : 0, 0); group.scale.setScalar(s);
    if (card.hit.object3D) { group.updateWorldMatrix(true, false); const o = card.hit.object3D; this.el.object3D.worldToLocal(o.position.setFromMatrixPosition(group.matrixWorld)); const m = this.set.scale.x * k; o.scale.set((WIDE + 6) * m, (TALL + 6) * m, 1); }
    if (!group.visible) return; const pale = clear * mix(1, 0.40, sink); plate.material.opacity = under.material.opacity = clear * mix(1, 0.75, sink); digit.mesh.material.opacity = pale; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    const f = g.cards[i]; if (card.of !== f) { card.of = f; const { c, map } = digit; c.clearRect(0, 0, 420, 260); c.font = '800 200px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = DIGIT; c.strokeStyle = DIGIT; c.lineWidth = 6; c.lineJoin = 'round'; c.fillText(String(f), 210, 202); c.strokeText(String(f), 210, 202); map.needsUpdate = true; }
  }
  /** The question; it goes when it is answered. */
  talk(t, part, P, k) {
    const { mesh, c, canvas, map } = this.ask, ink = letters(this.lang), text = this.step.game.ask[this.lang] ?? this.step.game.ask.en, up = pop(t, this.yours + 0.25, 0.38) * (1 - after(t, this.right + 0.9, 0.3)); mesh.visible = up > 0.01 && (!ink || ink.ready); if (!mesh.visible) return; const says = `${this.lang}|${text}`;
    if (this.ask.says !== says) { this.ask.says = says; const W = canvas.width, H = canvas.height, px = ink ? 80 : 74; c.clearRect(0, 0, W, H); c.font = fontOf(this.lang, px); const w = c.measureText(text).width + 110, h = 132, x = (W - w) / 2, y = (H - h) / 2, r = 60; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = '#fffaf0'; c.fill(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = INK; c.lineJoin = 'round'; c.lineWidth = px * 0.05; const yy = H / 2 + px * (ink ? 0.31 : 0.35); c.fillText(text, W / 2, yy); if (ink) c.strokeText(text, W / 2, yy); map.needsUpdate = true; }
    mesh.material.opacity = Math.min(1, up * 1.4); mesh.scale.setScalar(k * (0.7 + 0.3 * up)); mesh.position.set(X(part, P.x, P.d), Y(part, P.ask, P.d), -P.d);
  }
  /** Sparkles that fly out from one place, drift up a little, and go out. */
  burst(t, [x, y, z], many, size) { if (t <= 0 || t > 1.7) return; const FIRE = ['#ffa410', '#ff8fbb', '#ffc83a', '#ffd76a', '#8fd9a2']; for (let i = 0; i < many; i += 1) { const k = t / (1.0 + 0.6 * some(i, 1)); if (k >= 1) continue; const a = i * 2.399963, far = (0.7 + (0.35 + 0.7 * some(i, 2)) * (1 - (1 - k) ** 3)) * size, s = (0.14 + 0.10 * some(i, 3)) * size * Math.min(1, k * 9) * (1 - 0.45 * k); this.fire.add(x + Math.cos(a) * far * 1.2, y + Math.sin(a) * far * 0.8, z, s, s, FIRE[i % 5], (1 - k) ** 1.1, t * (some(i, 4) - 0.5) * 3); } }

  /* ---- sound: made here, from where it is seen; quiet beside the voice ---- */
  volume() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  bells(at, notes, loud, apart, long) {
    try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener; out.gain.value = loud * this.volume(); pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      notes.forEach((note, i) => [[1, 1], [2.76, 0.22]].forEach(([over, k]) => { const bell = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.01 + i * apart; bell.frequency.value = note * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(k, from + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, from + long); bell.connect(g); g.connect(out); bell.start(from); bell.stop(from + long + 0.05); this.sounds.push(bell); if (this.sounds.length > 40) this.sounds.splice(0, 20); })); setTimeout(() => pan.disconnect(), (notes.length * apart + long + 0.4) * 1000);
    } catch { /* a device that cannot make the sound still has the light */ }
  }
  chime(at, big) { this.bells(at, [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, big ? 5 : 4), big ? 0.15 : 0.1, 0.1, 1.1); }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; }
  remove() { this.hush(); for (const c of this.cards) { c.hit.remove(); c.digit.map.dispose(); } this.ask.map.dispose(); this.fire.mesh.removeFromParent(); this.fire.dispose(); }
}
