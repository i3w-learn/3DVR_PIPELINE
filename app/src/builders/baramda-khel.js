/**
 * THE GAME of "Top, middle, bottom; before, after, between" (baramda.js): "What is on the top?", "What comes before five?" Three cards stand in one straight row beside
 * the shelf (in a headset above it), or in the sky over the boats, so that what is asked about stays in sight. The right one sends its light to one of five small lanterns on the edge of the
 * landing stage. A card that does not fit shakes its head, grows pale and steps back. Nobody has to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: how a card is chosen, sparkles, bells). A step can have more than one round: the second begins when the first is won.
 * Things on cards are photographs of the things of this lesson (textures/baramda_cards.webp, tools/build/baramda-pictures.js); every sentence comes from GAME in
 * tools/build/topmiddle.js. All is a sum of the second of the step and of what was chosen in it.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { Dher, mesh } from './baramda-dher.js';
import { ROW } from './baramda-naav.js';
import { STAGE } from './baramda-ghar.js';
import { after, clamp01, during, mix, smooth } from './baramda-jan.js';
import { picture, quiet } from './baramda-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** A card is one wide: its picture, its word. The cards rise RISE after the question; a round nobody plays is answered SOON after it began; the next one begins NEXT after a right answer. */
const HIGH = 0.71, LABEL = 0.31, TALL = HIGH + LABEL, RISE = 0.8, OPEN = 1.35, SOON = 7.2, NEXT = 2.7, LAST = [4.8, 5.2], FLY = 0.3, FLIGHT = 1.0, INK = '#4a2211', THINGS = ['cat', 'chappals', 'shoes'], SAIL = { 4: '#c93a26', 5: '#c9790c', 6: '#7b3f8f' };
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4(), COL = new THREE.Color();
/** The five lanterns, from the left, and which round of which step (from 0) lights each. */
export const LAMPS = [0, 1, 2, 3, 4].map((n) => [ROW.x + 0.25 + (n - 2) * 0.46, 0, STAGE.z0 + 0.075]), LIGHTS = [[4, 0], [4, 1], [6, 0], [7, 0], [8, 0]];
/** Where the row stands before the eye: how far, [across, up] of its middle, how far apart, how wide a card is, how high over the middle the question stands, how wide it may be, in how many lines, how high its letters are. */
const SEATS = {
  shelf: { flat: { far: 1.2, x: -0.584, y: 0.02, gap: 0.386, size: 0.361, ask: 0.325, wide: 1.13, rows: 2, letter: 0.098 }, lens: { far: 1.40, x: -0.09, y: 0.212, gap: 0.226, size: 0.205, ask: 0.168, wide: 0.90, rows: 1, letter: 0.052 } },
  sea: { flat: { far: 1.2, x: -0.137, y: 0.448, gap: 0.435, size: 0.352, ask: 0.268, wide: 1.9, rows: 1, letter: 0.096 }, lens: { far: 2.2, x: -0.14, y: 0.20, gap: 0.225, size: 0.195, ask: 0.165, wide: 1.0, rows: 1, letter: 0.052 } },
};
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
const ATLAS = { W: 1024, H: 768 };

export class BaramdaKhel extends Khel {
  constructor({ el, root, set, plan }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.set = set; this.plan = plan; this.eye = [0, 1.12]; this.all = []; this.map = picture('baramda_cards.webp');
    this.bubble.mesh.removeFromParent(); this.bubble.mesh.geometry.dispose(); this.bubble.mesh.material.dispose(); this.bubble.map.dispose(); this.bubble = sheet(2048, 512, 1, 0.25, 40); this.bubble.says = ''; this.bubble.mesh.material.depthTest = false; this.bubble.mesh.visible = false; this.root.add(this.bubble.mesh);
    this.build(); this.lampsUp(); this.fish = this.aFish();
  }
  /** Five small brass lanterns with round glasses. */
  lampsUp() {
    const metal = (n, rows, cols) => { const D = new Dher(); LAMPS.forEach(([x, y, z]) => { D.pot([[0.0001, 0], [0.036, 0], [0.038, 0.007], [0.030, 0.014], [0.027, 0.020]], [x, y, z], '#b98a3e', n); D.pot([[0.028, 0.076], [0.031, 0.080], [0.024, 0.092], [0.010, 0.100], [0.0001, 0.102]], [x, y, z], '#b98a3e', n); D.band((k) => [x + 0.024 * Math.cos(Math.PI * k), y + 0.094 + 0.036 * Math.sin(Math.PI * k), z], { rows, cols, wide: 0.0026, high: 0.0026, out: [0, 0, 1], hue: '#b98a3e', uv: 1 }); }); return mesh(D, 'brass'); }; this.brass = metal(20, 12, 6); this.set.add(this.brass);
    const bulb = (n) => { const g = new THREE.LatheGeometry([[0.0001, 0.018], [0.024, 0.019], [0.031, 0.036], [0.032, 0.052], [0.027, 0.074], [0.0001, 0.078]].map(([r, y]) => new THREE.Vector2(r, y)), n), p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 1) { const k = 0.62 + 0.38 * Math.exp(-(((p.getY(i) - 0.044) / 0.020) ** 2)); c.set([1, mix(0.72, 1, k), mix(0.42, 1, k)], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; this.fine = [this.brass.geometry, bulb(20)]; this.plain = [metal(8, 6, 3).geometry, bulb(8)]; this.glass = quiet(new THREE.InstancedMesh(this.fine[1], new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }), LAMPS.length)); this.glass.frustumCulled = false; LAMPS.forEach((at, n) => { this.glass.setMatrixAt(n, M.makeTranslation(...at)); this.glass.setColorAt(n, COL.set('#7f8f90')); }); this.set.add(this.glass);
  }
  /** From far away (the last step) they are turned more plainly: they are a few dots high there. */
  lampsFrom(far) { [this.brass.geometry, this.glass.geometry] = far ? this.plain : this.fine; }
  /** A small silver fish that leaps where the lake is touched. */
  aFish() { const D = new Dher(); D.band((k) => [0, 0, mix(-0.075, 0.085, k)], { rows: 12, cols: 10, wide: (k) => 0.0015 + 0.017 * Math.sin(Math.PI * k ** 0.85) ** 0.8, high: (k) => 0.002 + 0.030 * Math.sin(Math.PI * k ** 0.85) ** 0.8, out: [0, 1, 0], hue: '#c98a3a', uv: 1 }); for (const s of [1, -1]) D.band((k) => [0, s * 0.034 * k, -0.068 - 0.036 * k], { rows: 4, cols: 5, wide: 0.0018, high: (k) => 0.006 + 0.010 * k, out: [0, 0.6, -0.6], hue: '#a85f24', uv: 1 }); const m = mesh(D, 'hull'); m.visible = false; m.frustumCulled = false; this.set.add(m); return m; }
  build() {
    const board = round(1, TALL, 0.10), photo = round(0.93, HIGH - 0.05, 0.07), rim = round(1.09, TALL + 0.09, 0.14); this.shared = [board, rim];
    for (let i = 0; i < 3; i += 1) {
      const flat = (geometry, more, order) => { const m = quiet(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more }))); m.renderOrder = order; return m; }, group = new THREE.Group(), plate = flat(board, { color: '#fff4dc' }, 32), face = flat(photo.clone(), { map: this.map }, 33), text = sheet(512, 160, 0.96, 0.30, 34), glow = flat(rim, { color: '#ffb92a' }, 31), number = sheet(384, 288, 0.93, 0.6975, 33);
      text.mesh.material.depthTest = number.mesh.material.depthTest = false; face.userData.uv = face.geometry.getAttribute('uv').clone(); face.position.y = number.mesh.position.y = LABEL / 2 - 0.006; text.mesh.position.y = -HIGH / 2 - 0.004; group.add(glow, plate, face, number.mesh, text.mesh); group.visible = false; this.root.add(group);
      const card = { i, group, plate, face, text, glow, number, hands: [], warm: 0, over: new Set(), says: '', of: null }; card.hit = this.target(card); this.cards.push(card);
    }
    photo.dispose();
  }
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 1.04, height: TALL + 0.04, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const m = box.getObject3D('mesh'); if (!m || m.userData.only) return; const raycast = m.raycast; m.raycast = (ray, hits) => { if (open()) raycast.call(m, ray, hits); }; m.userData.only = true; m.castShadow = false; m.receiveShadow = false; m.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  /* ---- what is remembered: which cards were chosen in each round of this step ---- */
  see(i, t, lang, lens) {
    letters(lang); const own = this.plan.steps[i], rounds = own.rounds ?? []; if (i !== this.index || t < this.last - 0.4) { this.all = rounds.map(() => []); this.rang = -1; this.cards.forEach((c) => c.over.clear()); this.hush(); this.before = t; }
    this.before = this.last !== undefined && i === this.index ? this.last : t; this.index = i; this.number = i + 1; this.lens = lens; this.lang = lang; this.last = t; this.playing = rounds.length > 0; if (!this.playing) { this.picks = []; this.step = {}; this.game = null; return; }
    let r = 0, from = own.yours[lang] ?? own.yours.en; this.starts = []; for (;;) { this.starts.push(from); const picks = this.all[r], final = r === rounds.length - 1, till = final ? own.length - LAST[rounds.length - 1] : from + SOON; if (!picks.some((p) => p.right) && t >= till) picks.push({ i: rounds[r].right, at: till, right: true, alone: true }); const won = picks.find((p) => p.right); if (final || !won || t < won.at + NEXT) { this.till = till; break; } from = won.at + NEXT; r += 1; }
    this.round = r; this.yours = from; this.picks = this.all[r]; this.step = { game: rounds[r] }; this.game = rounds[r][lang] ?? rounds[r].en;
  }
  open(i) { const t = this.last; return Boolean(this.playing) && !this.won && t > this.yours + OPEN && t < this.till && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.5; }
  /** What the story needs to know of round after round: from when it is asked, when it was won. */
  get story() { return this.playing ? this.all.map((_, r) => ({ from: this.starts[r] ?? Infinity, won: this.all[r].find((p) => p.right)?.at ?? Infinity, wrong: this.all[r].filter((p) => !p.right).at(-1)?.at ?? Infinity })) : null; }
  /** A step that is over: every round was won long ago. */
  static done(own) { return own.rounds ? own.rounds.map(() => ({ from: -99, won: -90, wrong: Infinity })) : null; }

  /** How far lantern `n` is lit. */
  lit(n) { const [i, r] = LIGHTS[n]; if (this.index !== i) return this.index > i ? 1 : 0; const won = this.all[r]?.find((p) => p.right)?.at ?? Infinity; return after(this.last, won + FLY + FLIGHT - 0.06, 0.35); }
  get seat() { return SEATS[this.index === 4 ? 'shelf' : 'sea'][this.lens ? 'lens' : 'flat']; }
  at(i) { const s = this.seat; return [(s.x + (i - 1) * s.gap) * s.far, this.eye[1] + s.y * s.far, -s.far]; }
  show(t, dt, touch, clock) {
    this.fire.begin(); this.halo.begin(); const W = this.right, E = this.yours; this.cards.forEach((c) => this.card(c, this.playing && t > E ? t : 0, dt)); this.speak(t);
    LAMPS.forEach((at, n) => { const k = this.lit(n); let more = 0; touch.of(`lamp${n}`, (q, a) => { more = Math.max(more, Math.exp(-a * 1.6) * (q ? 0.5 + 0.5 * Math.cos(a * 16) : 1) * smooth(a / 0.08)); }); const g = clamp01(k + 0.8 * more); this.glass.setColorAt(n, COL.set('#7f8f90').lerp(B2.set('#fff0b8'), g)); if (g > 0.02) { A.set(at[0], at[1] + 0.05, at[2] + 0.03); this.set.localToWorld(A); const beat = 1 + 0.06 * Math.sin(clock * 2.1 + n * 1.7); this.halo.add(A.x, A.y, A.z, 0.34 * beat * g, 0.34 * beat * g, '#ff9f38', 0.75 * g); } }); this.glass.instanceColor.needsUpdate = true;
    for (const q of touch.things.values()) if (q.warm > 0.02) this.halo.add(q.at.x, q.at.y, q.at.z + 0.10, q.r * 3.2, q.r * 3.2, '#ffd37a', 0.42 * q.warm);
    if (this.playing && t > W) {
      const big = !this.won?.alone, n = LIGHTS.findIndex(([i, r]) => i === this.index && r === this.round), s = this.seat; A.set(...this.at(this.step.game.right)); A.z += 0.05; this.burst(t - W - 0.05, A, big ? 34 : 24, s.size * s.far * 1.1); if (this.rang !== this.round) { this.rang = this.round; if (t - W < 0.5) this.chime(A, big); }
      const k = (t - W - FLY) / FLIGHT; B.set(...LAMPS[n]); B.y += 0.05; this.set.localToWorld(B); if (k > 0 && k < 1.3) for (let j = 0; j < 12; j += 1) { const q = k - j * 0.025; if (q <= 0 || q > 1) continue; const e = smooth(q), u = 1 - e, size = (j ? 0.07 * (1 - j / 12) : 0.13) * (0.7 + 0.3 * s.far); this.halo.add(u * u * A.x + 2 * u * e * (A.x + B.x) / 2 + e * e * B.x, u * u * A.y + 2 * u * e * (A.y + 0.16) + e * e * B.y, u * u * A.z + 2 * u * e * (A.z + B.z) / 2 + e * e * B.z, size, size, j ? '#ffb347' : '#fff0b0', 0.9 * (1 - j / 12)); } this.burst(t - W - FLY - FLIGHT, B, 12, 0.16);
    }
    this.fire.end(); this.halo.end();
  }
  card(card, t, dt) {
    const { i, group, plate, glow, face, text, number } = card, s = this.seat, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, what = game?.cards[i], miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity;
    const from = E + RISE + i * 0.12, up = t ? pop(t, from, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.5, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.9, 0.2) : 0, clear = Math.min(1, t ? clamp01((t - from) / 0.25) : 0) * (1 - leave) * mix(1, 0.42, sink); card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9);
    const [x, y, z] = this.at(i), size = s.size * s.far; group.visible = clear > 0.01; group.position.set(x, y + (0.008 * Math.sin(this.last * 1.6 + i * 1.3) - 0.03 * sink) * size, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.04 * card.warm + 0.05 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y, z); card.hit.object3D.scale.setScalar(size); } if (!group.visible || !game) return; for (const m of [plate, face, text.mesh, number.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    const pic = THINGS.indexOf(what); face.visible = pic >= 0; number.mesh.visible = pic < 0; if (card.of !== what) { card.of = what; if (pic >= 0) { const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((pic % 2) + was.getX(k)) / 2, (pic < 2 ? 0.5 : 0) + was.getY(k) / 2); uv.needsUpdate = true; } else { const { c, canvas, map } = number; c.clearRect(0, 0, canvas.width, canvas.height); c.font = '800 250px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = SAIL[what] ?? '#2f6f78'; c.fillText(String(what), canvas.width / 2, canvas.height / 2 + 100); map.needsUpdate = true; } }
    const word = this.game.names[i], says = `${this.lang}|${word}`, ink = letters(this.lang); if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, set = fit(c, word, this.lang, canvas.width - 24, canvas.height, 112, 1); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** The question over the row, or what is said after a card. */
  line(t) { const E = this.yours, W = this.right, G = this.game; if (!this.playing || !G || t < E) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: this.round < this.plan.steps[this.index].rounds.length - 1 ? W + NEXT - 0.05 : W + 3.3 }; const X = this.wrong; return t >= X && t < X + 1.7 ? { text: G.wrong, from: X + 0.1, to: X + 1.7 } : { text: G.ask, from: t >= X ? X + 1.7 : E + 0.3, to: Infinity }; }
  speak(t) {
    const line = this.line(t), { mesh: m } = this.bubble, ink = letters(this.lang), s = this.seat; m.visible = false; if (!line || (ink && !ink.ready)) return; const k = pop(t, line.from, 0.38) * (1 - after(t, line.to - 0.16, 0.16)); if (k <= 0.01) return; const wide = (s.letter * 2048) / 128 / (this.lang === 'en' ? 1 : 1.06), says = `${this.lang}|${line.text}|${s.rows}|${s.letter}`; if (this.bubble.says !== says) { this.bubble.says = says; this.drawPlate(line.text, (s.wide / wide) * 2048, s.rows); }
    m.visible = true; m.scale.setScalar(wide * s.far * k); const [x, y, z] = this.at(1); m.position.set(x, y + s.ask * s.far, z + 0.002);
  }
  drawPlate(text, most, rows) { const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, pad = 46; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, Math.min(W - 40, most) - pad * 2, H - 60, 128, rows); if (!set) return; const w = set.wide + pad * 2, h = set.step * set.lines.length + 44, y = H / 2 - h / 2; c.lineWidth = 12; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 56); c.stroke(); c.fill(); write(c, set, W / 2, H / 2, INK); map.needsUpdate = true; }

  /** The small brass bell of a boat, once, from where the boat lies. */
  bell(at, note = 880) { try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener; out.gain.value = 0.10 * this.volume(); pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination); for (const [n, late] of [[note, 0], [note, 0.24]]) for (const [over, loud] of [[1, 1], [2.76, 0.25], [5.4, 0.08]]) { const o = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.01 + late; o.frequency.value = n * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 0.006); g.gain.exponentialRampToValueAtTime(0.0006, from + 1.0); o.connect(g); g.connect(out); o.start(from); o.stop(from + 1.05); this.sounds.push(o); } if (this.sounds.length > 60) this.sounds.splice(0, 30); } catch { /* without sound the light is still there */ } }
  /** Has the clock just passed second `at`, in play and not by a jump? */
  passes(at) { return this.before < at && this.last >= at && this.last - this.before < 0.35; }
  remove() { super.remove(); this.map.dispose?.(); this.shared.forEach((g) => g.dispose()); [...this.fine, ...this.plain].forEach((g) => g.dispose()); this.fish.geometry.dispose(); this.glass.material.dispose(); this.glass.dispose(); this.bubble.mesh.geometry.dispose(); this.bubble.mesh.material.dispose(); this.bubble.map.dispose(); for (const c of this.cards) { for (const m of [c.plate, c.face, c.glow, c.text.mesh, c.number.mesh]) m.material.dispose(); for (const m of [c.face, c.text.mesh, c.number.mesh]) m.geometry.dispose(); c.text.map.dispose(); c.number.map.dispose(); } }
}
const B2 = new THREE.Color();
