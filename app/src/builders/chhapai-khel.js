/**
 * The four rounds of "Number names 1 to 20" (chhapai.js), after five, ten, fifteen and twenty: one letter of the word is gone, and the aunt asks which. Three wooden letters stand in
 * trays before the child; the right one jumps into its place, and the press prints the sheet. If nobody chooses, the right one goes by itself, so a class never waits.
 *
 * ONE thing is remembered: which trays were chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum of the second of the
 * step and those choices. The sentences come from tools/build/numbernames.js: they are written, never spoken. Registers nothing.
 */
import { glowStar, softDot, sprites } from './finish-kit.js';
import { Dher } from './chhapai-dher.js';
import { BLOCK, DEEP, inkOf, maple } from './chhapai-akshar.js';
import { AT } from './chhapai-ghar.js';
import { TAU, after, clamp01, during, mix, quiet, shady, smooth, some, spots } from './chhapai-log.js';

/** How long before the end of a step the right one goes by itself; when the trays come, and when they can be chosen, after the turn begins. */
const BY_ITSELF = 4.5, RISE = 0.7, OPEN = 1.35;
/** From the right choice: the letter jumps, it lands, and the press is down. */
export const JUMP = 0.15, LAND = 0.75, PRINT = 1.35;
/** The three trays: before the bench, over the word, between the figure and the aunt. */
const TRAY = { x: 0.255, y: 1.375, z: -1.35, wide: 0.45, tall: 0.47, apart: 0.485 }, TALK = { x: 0.60, y: 1.80, z: -1.9, wide: 1.3, tall: 0.52 };
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };

const faces = {}, FONT = { hi: ['ChhapaiHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['ChhapaiHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['ChhapaiOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) { const [name, file] = FONT[lang] ?? []; if (!name) return null; return (faces[name] ??= { ready: false, load: new FontFace(name, `url(lib/fonts/${file})`).load().then((f) => { document.fonts.add(f); faces[name].ready = true; }).catch((e) => { faces[name].ready = true; console.error('[chhapai-khel] could not load letters', e); }) }); }
/** A text in at most two lines, as large as fits, never larger than `size`. */
function fit(c, text, lang, w, size) {
  const own = FONT[lang]?.[0], words = text.split(' '), font = (px) => (own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`);
  for (let px = size; px > 10; px *= 0.96) { c.font = font(px); const long = (l) => c.measureText(l).width, step = px * (own ? 1.34 : 1.16); if (long(text) <= w * 0.72) return { font: c.font, size: px, lines: [text], wide: long(text), step, own }; let best = null; for (let i = 1; i < words.length; i += 1) { const l = [words.slice(0, i).join(' '), words.slice(i).join(' ')], m = Math.max(...l.map(long)); if (!best || m < best.wide) best = { lines: l, wide: m }; } if (best && best.wide <= w) return { font: c.font, size: px, ...best, step, own }; if (!best && long(text) <= w) return { font: c.font, size: px, lines: [text], wide: long(text), step, own }; }
  return null;
}

export class Khel {
  /** `rounds`: { step number: { letters, right, gap } }; `says`: the sentences, { ask, yes, wrong } for each language. */
  constructor({ el, root, akshar, stuffs, map, rounds, says, sound }) {
    Object.assign(this, { el, akshar, stuffs, wood: map, rounds, says, sound }); this.root = new THREE.Group(); root.add(this.root); this.picks = []; this.cards = []; this.last = 0; this.number = 0; this.dots = softDot(64); this.stars = glowStar(); this.halo = spots(sprites(12, this.dots, { glow: 0.45, order: 5 })); this.fire = spots(sprites(70, this.stars, { glow: 0.3, order: 7 })); this.root.add(this.halo.mesh, this.fire.mesh);
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 512; const own = new THREE.CanvasTexture(canvas); own.colorSpace = THREE.SRGBColorSpace; own.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(TALK.wide, TALK.tall), new THREE.MeshBasicMaterial({ map: own, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); mesh.renderOrder = 8; mesh.visible = false; this.root.add(mesh); this.bubble = { canvas, map: own, mesh, c: canvas.getContext('2d'), says: '' };
    letters('hi'); letters('or');
  }
  /** The trays and the empty place in the word: made at the start, so that nothing waits when a round begins. */
  build() {
    const { wide: w, tall: h } = TRAY, a = new Dher(), t = 0.022, d = 0.11, c = '#c39a6c'; for (const s of [1, -1]) a.box([t, h, d], [s * (w / 2 - t / 2), 0, 0], c, { edge: 0.005 }).box([w - 2 * t, t, d], [0, s * (h / 2 - t / 2), 0], c, { edge: 0.005 }); a.box([w - 2 * t, h - 2 * t, 0.012], [0, 0, -d / 2 + 0.006], '#4c3a2b', { edge: 0 }); const g = a.mesh(this.stuffs.pale, false), rim = new Dher(); rim.box([w + 0.035, h + 0.035, 0.01], [0, 0, -d / 2 - 0.006], '#ffffff', { edge: 0.004 }); const plate = rim.mesh(this.stuffs.pale, false).geometry; this.gold = new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true });
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), board = i ? shady(new THREE.Mesh(g.geometry, g.material), false, false) : shady(g, false, false), ink = maple(this.wood), sign = shady(new THREE.Mesh(new THREE.BufferGeometry(), ink), false, false), glow = quiet(new THREE.Mesh(plate, this.gold.clone())); glow.visible = false; group.add(board, sign, glow); group.visible = false; this.root.add(group); const card = { i, group, sign, ink, glow, warm: 0, over: new Set() }; card.hit = this.hitBox(card); this.cards.push(card); }
    const slot = new Dher(), q = 0.012; for (const s of [1, -1]) slot.box([q, BLOCK, q], [s * 0.5, BLOCK / 2, 0], '#ffffff', { edge: 0 }).box([1, q, q], [0, s > 0 ? BLOCK - q / 2 : q / 2, 0], '#ffffff', { edge: 0 }); this.slot = quiet(slot.mesh(this.gold.clone(), false)); this.slot.material = this.gold.clone(); this.slot.visible = false; this.root.add(this.slot);
  }
  hitBox(card) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: TRAY.wide, height: TRAY.tall, depth: 0.12 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; quiet(mesh); mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Look at the clock, before anybody is moved. `yours`: the second the child's turn begins, `long`: the step's length. */
  see(number, t, yours, long) {
    if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = false; this.cards.forEach((c) => c.over.clear()); } this.round = this.rounds[number] ?? null; Object.assign(this, { number, last: t, yours, long, step: { game: this.round } });
    if (this.round && !this.won && t >= long - BY_ITSELF) this.picks.push({ i: this.round.right, at: long - BY_ITSELF, right: true, alone: true });
    this.shown = Boolean(this.round && t > yours && t < this.right + LAND + 0.3);
  }
  get won() { return this.picks.find((p) => p.right) ?? null; }
  get right() { return this.won?.at ?? Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  open(i) { const t = this.last; return Boolean(this.round) && !this.won && t > this.yours + OPEN && t < this.long - BY_ITSELF && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.6; }
  choose(i) { if (this.open(i)) { const right = i === this.round.right; this.picks.push({ i, at: this.last, right }); this.sound.play(right ? 'tok' : 'soft'); } }
  /** How far the letter that is asked for is away from the word: 0 there, 1 gone. */
  gone(t) { return this.round ? after(t, this.yours + 0.1, 0.5) * (t < this.right + LAND ? 1 : 0) : 0; }

  /** Each frame. `word`, `n`: the word of now; `head`: the top of the aunt's head; `lang`. */
  show(t, sec, { word, n, head, lang }) {
    this.halo.begin(); this.fire.begin(); if (!this.cards.length && this.akshar.done) this.build(); const R = this.round, E = this.yours, W = this.right, on = Boolean(R) && t > E;
    for (const card of this.cards) this.#card(card, on ? t : -1, sec, word, n);
    if (this.slot) { const k = on ? after(t, E + 0.45, 0.4) * (1 - after(t, W + LAND - 0.1, 0.12)) : 0, l = on ? this.akshar.rowOf(word, n > 12 && n < 20)[R.gap] : null; this.slot.visible = k > 0.02; if (k > 0.02) { this.slot.position.set(l.x, AT.ledge.y, AT.ledge.z + 0.05); this.slot.scale.set(l.w - 0.012, l.k, 1); this.slot.material.opacity = k * (0.65 + 0.35 * Math.sin(t * 4)); this.halo.add([l.x, AT.ledge.y + 0.2, AT.ledge.z + 0.02], [0.5, 0.6], [1, 0.72, 0.25, 0.28 * k * (0.75 + 0.25 * Math.sin(t * 4))]); } }
    this.#talk(on ? t : -1, lang, head);
    if (on && t > W + LAND) { const l = this.akshar.place(word, n, R.gap), q = t - W - LAND; for (let i = 0; i < 46 && q < 1.6; i += 1) { const life = 0.9 + 0.6 * some(i, 1), k = q / life; if (k >= 1) continue; const a = i * 2.399963, far = (0.16 + 0.42 * some(i, 2)) * (1 - (1 - k) ** 3), s = (0.05 + 0.05 * some(i, 3)) * Math.min(1, k * 9) * (1 - 0.45 * k); this.fire.add([l[0] + Math.cos(a) * far * 1.3, l[1] + Math.sin(a) * far * 0.8 + 0.12 * k * k, l[2] + 0.06], [s, s], [[1, 0.65, 0.1], [1, 0.85, 0.45], [1, 0.5, 0.3]][i % 3].concat((1 - k) ** 1.1)); } if (!this.rang && q < 0.4) { this.rang = true; this.sound.play('chime'); } }
    this.halo.end(); this.fire.end();
  }
  #card(card, t, sec, word, n) {
    const { i, group, sign, ink, glow } = card, E = this.yours, W = this.right, mine = i === this.round?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t > 0 ? pop(t, E + RISE + i * 0.13, 0.5) : 0, leave = t > 0 ? after(t, mine ? W + LAND : W, 0.35) : 1, sink = after(t, miss, 0.45), size = up * (1 - leave), big = mine ? during(t, W, W + 0.6, 0.15) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, sec * 9); group.visible = size > 0.01; const shake = t > miss ? 0.025 * Math.sin((t - miss) * 26) * Math.exp(-(t - miss) * 5) : 0, x = TRAY.x + (i - 1) * TRAY.apart + shake, y = TRAY.y - 0.2 * (1 - clamp01(up)), z = TRAY.z - 0.08 * sink + 0.02 * big; group.position.set(x, y, z); group.rotation.set(0, -0.10 * (i - 1), 0); group.scale.setScalar(Math.max(0.001, size * (1 - 0.12 * sink) * (1 + 0.05 * card.warm + 0.05 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.copy(group.position).applyMatrix4(this.root.matrixWorld); card.hit.object3D.rotation.copy(group.rotation); } if (!group.visible) return;
    const c = this.round.letters[i], g = this.akshar.letters[c]; if (sign.geometry !== g) sign.geometry = g; ink.userData.u.ink.value.set(inkOf(n)).multiplyScalar(mix(1, 0.4, sink)); ink.userData.u.lit.value = 0.35 * card.warm + 0.4 * big; const l = this.akshar.rowOf(word, n > 12 && n < 20)[this.round.gap], k = mine ? clamp01((t - W - JUMP) / (LAND - JUMP)) : 0, s0 = 0.94, y0 = -BLOCK * s0 / 2;
    /* the right one leaves its tray and jumps, in an arc, to its place in the word */ if (k > 0) { group.updateMatrix(); const p = (this.to ??= new THREE.Vector3()).set(l.x, AT.ledge.y, AT.ledge.z - DEEP / 2 + 0.015).applyMatrix4((this.back ??= new THREE.Matrix4()).copy(group.matrix).invert()), q = smooth(k); sign.position.set(mix(0, p.x, q), mix(y0, p.y, k ** 1.6) + 0.12 * Math.sin(Math.PI * k), mix(-0.05, p.z, q) + 0.06 * Math.sin(Math.PI * k)); sign.scale.setScalar(mix(s0, l.k / group.scale.x, q)); } else { sign.position.set(0, y0, -0.05); sign.scale.setScalar(s0); } sign.visible = k < 1;
    const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; if (shine > 0.02) this.halo.add([x, y, z - 0.08], [0.95, 0.95], [1, 0.69, 0.18, 0.6 * shine]);
  }
  /** What stands in the bubble at second `t`. */
  #line(t) { const S = this.says, W = this.right, X = this.wrong, one = S[this.lang] ?? S.en; if (t < 0) return null; if (t >= W) return { text: one.yes, from: W + 0.1, to: W + 1.9 }; return t >= X && t < X + 2.4 ? { text: one.wrong, from: X + 0.1, to: X + 2.4 } : { text: one.ask, from: (t >= X ? X + 2.4 : this.yours) + 0.15, to: Infinity }; }
  #talk(t, lang, head) {
    this.lang = lang; const line = this.#line(t), { mesh } = this.bubble, face = letters(lang); mesh.visible = false; if (!line || (face && !face.ready)) return; const k = pop(t, line.from, 0.34) * (1 - after(t, line.to - 0.16, 0.16)); if (k <= 0.01) return; const tail = Math.max(-0.48, Math.min(0.48, head[0] - TALK.x)), says = `${lang}|${line.text}`; if (this.bubble.says !== says) { this.bubble.says = says; this.#draw(line.text, tail, lang); } mesh.visible = true; mesh.scale.setScalar(k); mesh.position.set(TALK.x + tail * (1 - k), TALK.y + (TALK.tall / 2) * k, TALK.z);
  }
  #draw(text, tail, lang) {
    const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, foot = 84; c.clearRect(0, 0, W, H); const set = fit(c, text, lang, W - 190, 124); if (!set) return; const w = Math.max(420, set.wide + 120), h = set.step * set.lines.length + 62, tx0 = W / 2 + (tail * W) / TALK.wide, x = Math.min(W - w - 10, Math.max(10, (W - w) / 2 + Math.max(0, tx0 + 90 - (W + w) / 2))), y = H - foot - h, tx = Math.max(x + 90, Math.min(x + w - 90, tx0)), tip = tx + 34; c.lineWidth = 13; c.strokeStyle = '#b9742c'; c.fillStyle = '#fff8e8'; c.lineJoin = 'round';
    const wedge = () => { c.beginPath(); c.moveTo(tx - 48, y + h - 12); c.lineTo(tip, H - 10); c.lineTo(tx + 48, y + h - 12); c.closePath(); }, plate = () => { const r = 56, X = x + w, Y = y + h; c.beginPath(); c.moveTo(x + r, y); c.arcTo(X, y, X, Y, r); c.arcTo(X, Y, x, Y, r); c.arcTo(x, Y, x, y, r); c.arcTo(x, y, X, y, r); c.closePath(); }; wedge(); c.stroke(); plate(); c.stroke(); c.fill(); wedge(); c.fill();
    c.font = set.font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = '#3a2316'; c.lineWidth = set.own ? set.size * 0.055 : 0; const first = y + h / 2 - (set.step * (set.lines.length - 1)) / 2 + set.size * (set.own ? 0.33 : 0.35); set.lines.forEach((l, i) => { c.fillText(l, x + w / 2, first + i * set.step); if (set.own) c.strokeText(l, x + w / 2, first + i * set.step); }); map.needsUpdate = true;
  }
  remove() { for (const c of this.cards) { c.hit.remove(); c.ink.dispose(); c.glow.material.dispose(); } if (this.cards.length) { this.cards[0].group.children[0].geometry.dispose(); this.cards[0].glow.geometry.dispose(); this.slot.geometry.dispose(); this.slot.material.dispose(); this.gold.dispose(); } this.bubble.map.dispose(); this.bubble.mesh.geometry.dispose(); this.bubble.mesh.material.dispose(); for (const s of [this.halo, this.fire]) { s.mesh.geometry.dispose(); s.mesh.material.dispose(); } this.dots.dispose(); this.stars.dispose(); this.root.removeFromParent(); }
}
void TAU;
