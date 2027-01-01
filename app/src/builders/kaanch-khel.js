/**
 * The five rounds of "Blends" (kaanch.js), after the crab, the frog, the plate, the stone and the train: the two letters are gone from the word on the beam, and the old glassblower asks
 * which. Two or three pieces of glass stand on boards before the child; the right one flies up into its place. If nobody chooses, it goes by itself, so a class never waits; a wrong one
 * only steps back, and the child may choose again. For every round one glass drop under the beam lights up and stays alight.
 *
 * ONE thing is remembered: which boards were chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum of the second of the
 * step and those choices. The sentences come from tools/build/blends.js: they are written, never spoken. Registers nothing.
 */
import { glowStar, softDot, sprites } from './finish-kit.js';
import { Dher } from './kaanch-dher.js';
import { AT } from './kaanch-ghar.js';
import { HAATH } from './kaanch-haath.js';
import { HUE } from './kaanch-sheesha.js';
import { HANDS } from './kaanch-tan.js';
import { after, clamp01, during, mix, quiet, shady, smooth, some, spots } from './kaanch-log.js';

/** How long before the end of a step the right one goes by itself; when the boards come, and when they can be chosen, after the turn begins. */
const BY_ITSELF = 4.5, RISE = 0.7, OPEN = 1.35;
/** From the right choice: the glass leaves its board, and it is in the word. */
const JUMP = 0.12, LAND = 0.85;
const CARD = { y: 1.415, z: -1.50, wide: 0.505, tall: 0.47, apart: 0.545 }, TALK = { x: 1.43, y: 1.75, z: -1.70, wide: 0.98, tall: 0.62 }, TALK_WORN = { x: 1.34, y: 1.75, z: -1.90 }, DROPS = [-1.0, -0.8, 0.62, 0.82, 1.02], DROP_HUE = ['#f23a22', '#17a84c', '#08aab4', '#2b78f5', '#ffb010'];
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };

const faces = {}, FONT = { hi: ['KaanchHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['KaanchHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['KaanchOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) { const [name, file] = FONT[lang] ?? []; if (!name) return null; return (faces[name] ??= { ready: false, load: new FontFace(name, `url(lib/fonts/${file})`).load().then((f) => { document.fonts.add(f); faces[name].ready = true; }).catch((e) => { faces[name].ready = true; console.error('[kaanch-khel] could not load letters', e); }) }); }
/** A text in as few lines as let it be `size` high, three at most. */
function fit(c, text, lang, w, size) {
  const own = FONT[lang]?.[0], words = text.split(' '), font = (px) => (own ? `${Math.round(px * 1.04)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`);
  for (let px = size; px > 10; px *= 0.96) { c.font = font(px); const lines = []; let l = ''; for (const a of words) { const more = l ? `${l} ${a}` : a; if (c.measureText(more).width <= w || !l) l = more; else { lines.push(l); l = a; } } lines.push(l); const wide = Math.max(...lines.map((a) => c.measureText(a).width)); if (wide <= w && lines.length <= 3) return { font: c.font, size: px, lines, wide, step: px * (own ? 1.34 : 1.16), own }; }
  return null;
}

export class Khel {
  /** `rounds`: { number of the step from 0: { pairs, right } }; `says`: { ask, yes, wrong } for each language. */
  constructor({ el, on, akshar, stuffs, rounds, says, sound }) {
    Object.assign(this, { el, akshar, stuffs, rounds, says, sound }); this.root = new THREE.Group(); on.add(this.root); this.picks = []; this.cards = []; this.last = 0; this.i = -1; this.dots = softDot(64); this.stars = glowStar(); this.halo = spots(sprites(16, this.dots, { glow: 0.45, order: 5 })); this.fire = spots(sprites(52, this.stars, { glow: 0.3, order: 7 })); this.root.add(this.halo.mesh, this.fire.mesh);
    const canvas = document.createElement('canvas'); canvas.width = 980; canvas.height = 620; const own = new THREE.CanvasTexture(canvas); own.colorSpace = THREE.SRGBColorSpace; own.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(TALK.wide, TALK.tall), new THREE.MeshBasicMaterial({ map: own, transparent: true, depthWrite: false, fog: false, toneMapped: false }))); mesh.renderOrder = 8; mesh.visible = false; this.root.add(mesh); this.bubble = { canvas, map: own, mesh, c: canvas.getContext('2d'), says: '' }; letters('hi'); letters('or'); this.build();
  }
  /** Boards, the empty place in the word and the five drops: made at the start, so that nothing waits when a round begins. */
  build() {
    const { wide: w, tall: h } = CARD, a = new Dher(), d = 0.03; a.box([w, h, d], [0, 0, -d / 2], '#a87c54', { edge: 0.012 }); const face = new Dher(); face.box([w - 0.045, h - 0.045, 0.012], [0, 0, 0.002], '#efe0c2', { edge: 0.006 }); const rim = new Dher(); rim.box([w + 0.035, h + 0.035, 0.01], [0, 0, -d - 0.004], '#ffffff', { edge: 0.005 }); const G = a.mesh(this.stuffs.pale, true).geometry, F = face.mesh(this.stuffs.plain, false).geometry, R = rim.mesh(this.stuffs.pale, false).geometry; this.gold = new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }); this.shapes = [G, F, R];
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), glow = quiet(new THREE.Mesh(R, this.gold.clone())); glow.visible = false; group.add(shady(new THREE.Mesh(G, this.stuffs.pale), true, false), shady(new THREE.Mesh(F, this.stuffs.plain), false, false), glow); group.visible = false; this.root.add(group); const card = { i, group, glow, warm: 0, over: new Set(), x: 0 }; card.hit = this.hitBox(card); this.cards.push(card); }
    const slot = new Dher(), q = 0.014; for (const s of [1, -1]) slot.box([q, 1, q], [s * 0.5, 0.5, 0], '#ffffff', { edge: 0 }).box([1, q, q], [0, s > 0 ? 1 - q / 2 : q / 2, 0], '#ffffff', { edge: 0 }); this.slot = quiet(slot.mesh(this.gold, false)); this.slot.material = this.gold.clone(); this.slot.visible = false; this.root.add(this.slot); this.shapes.push(this.slot.geometry);
    const drop = new Dher(); drop.lathe([[0.001, -0.165], [0.026, -0.155], [0.042, -0.125], [0.040, -0.095], [0.020, -0.050], [0.007, -0.022], [0.004, 0.0]], [0, 0, 0], '#ffffff', { across: 14 }); const dg = drop.mesh(this.stuffs.plain, false).geometry; this.shapes.push(dg); this.drops = DROPS.map((x, i) => { const s = new THREE.MeshStandardMaterial({ color: '#8fb4c0', roughness: 0.1, metalness: 0, envMapIntensity: 1.6 }), m = quiet(new THREE.Mesh(dg, s)); m.position.set(x, AT.beam.y - 0.095, AT.beam.z + 0.02); this.root.add(m); m.hue = new THREE.Color(DROP_HUE[i]); return m; }); this.pale = new THREE.Color('#8fb4c0');
  }
  hitBox(card) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: CARD.wide, height: CARD.tall, depth: 0.14 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; quiet(mesh); mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', (e) => this.touch?.aim(e, () => this.choose(card.i))); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** When the child's turn begins in step `i`: when the thing has done its trick. */
  turn(i, K) { const R = this.rounds[i]; return R ? Math.max(K.w2 + 2.2, R.from ?? 0) : Infinity; }
  /** Look at the clock, before anybody is moved. */
  see(i, t, K, long) {
    if (i !== this.i || t < this.last - 0.4) { this.picks = []; this.rang = false; this.cards.forEach((c) => c.over.clear()); } this.round = this.rounds[i] ?? null; this.yours = this.round ? this.turn(i, K) : Infinity; Object.assign(this, { i, last: t, long });
    if (this.round && !this.won && t >= long - BY_ITSELF) this.picks.push({ i: this.round.right, at: long - BY_ITSELF, right: true, alone: true });
  }
  get won() { return this.picks.find((p) => p.right) ?? null; }
  get right() { return this.won?.at ?? Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  open(i) { const t = this.last; return Boolean(this.round) && i < this.round.pairs.length && !this.won && t > this.yours + OPEN && t < this.long - BY_ITSELF && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.35; }
  choose(i) { if (this.open(i)) { const right = i === this.round.right; this.picks.push({ i, at: this.last, right }); this.sound.play(right ? 'tok' : 'soft'); } }

  /** What the round changes in the moment `s` of the story: the word, the thing, both people. */
  lay(s, t, P, story) {
    const R = this.round, E = this.yours, W = this.right, X = this.wrong; this.parts = []; if (!R || t < E) return; const g = s.glass, p = g.pair, L = this.akshar.layout[story.plan.words[this.i - 1]], mine = g.parts.find((a) => a.key === p), home = { x: mine.x, y: mine.y, z: mine.z, size: mine.size }; this.home = { ...home, wide: L.pair.wide * home.size };
    s.thing.place = { k: mix(1, 0.62, after(t, E, 0.6) * (1 - after(t, W + LAND + 0.1, 0.6))) };
    const leave = after(t, E + 0.05, 0.42), fly = clamp01((t - W - JUMP) / (LAND - JUMP)); if (t < E + 0.5) { const k = 1 - leave; mine.size *= Math.max(0.002, k); mine.x += (home.size - mine.size) * L.pair.wide / 2; mine.y += (home.size - mine.size) * 0.5; mine.glow += leave; mine.glowB += leave; } else if (fly < 1) g.parts.splice(g.parts.indexOf(mine), 1); else { const k = Math.exp(-(t - W - LAND) * 2.4), q = (t - W - LAND) / 0.6; mine.glow += 0.9 * k; mine.glowB += 0.9 * k; if (q < 1) mine.beam = [mix(-0.25, L.pair.wide + 0.25, q), 0.15, Math.sin(Math.PI * q)]; for (const a of g.parts) if (a.clear) a.glow += 0.5 * k; }
    R.pairs.forEach((pair, i) => { const c = this.#stand(i, t); if (c.size < 0.01) return; const wide = this.akshar.of.head.pairs[pair].wide, cap = Math.min(0.285, 0.385 / wide), k = i === R.right ? smooth(fly) : 0; if (k >= 1) return; const size = mix(cap * c.size, home.size, k), x = mix(c.x * 0.975 - (wide * cap * c.size) / 2, home.x, k), y = mix(c.y - (cap * c.size) / 2, home.y, clamp01(fly) ** 0.8) + 0.10 * Math.sin(Math.PI * k), z = mix(c.z + 0.055 * c.size, home.z, smooth((fly - 0.45) / 0.55)); if (t > E + 0.5) this.parts.push({ key: `${pair}~`, ch: pair, x, y, z, size, melt: 1, glow: 0.28 + 0.5 * c.warm + 1.0 * during(t, i === R.right ? W : 1e9, W + LAND + 0.2, 0.1, 0.2), glowB: 0.28 + 0.5 * c.warm + 1.0 * during(t, i === R.right ? W : 1e9, W + LAND + 0.2, 0.1, 0.2), beam: [0, 1, 0], dim: mix(1, 0.42, c.sink) }); });
    /* she asks with an open hand, the boy thinks; both are glad at the right one; at a wrong one she only shakes her head a little and smiles */
    const ask = during(t, E + 0.1, Math.min(W, this.long) - 0.1, 0.35), glad = after(t, W + LAND - 0.15, 0.3), no = t > X ? during(t, X + 0.1, X + 1.5, 0.2) : 0, { munna: m, nani: b } = s, mid = [0, CARD.y, CARD.z], word = [0, AT.beam.y + 0.2, AT.beam.z]; if (t > E) { m.gaze = t < W ? (Math.floor((t - E) / 1.9) % 2 ? mid : word) : t < W + LAND + 0.5 ? word : 'child'; b.gaze = t < W ? (t < E + 1.0 || Math.floor((t - E) / 2.3) % 2 ? 'child' : mid) : t < W + LAND + 0.4 ? word : 'child'; }
    b.arms[1].push([ask * (1 - no), () => story.to(P.nani, 1, [0.9, CARD.y - 0.02, CARD.z - 0.1], HANDS.flat, 0.86)]); b.turn += (no ? 0.12 * no * Math.sin((t - X) * 7) : 0); b.face.laugh = Math.max(b.face.laugh, 0.6 * during(t, E + 0.2, E + 1.4, 0.3), 0.75 * glad); b.face.glad = Math.max(b.face.glad, 0.6 * glad); m.arms[0].push([ask, () => HAATH.touch(P.munna, 0, [0.35, -0.72, 0.62], [-0.25, 0.95, 0.1], [-0.4, 0.1, -0.9], HANDS.point, 0.5)]); m.roll += 0.07 * ask * Math.sin((t - E) * 0.9); m.face.browUp += 0.3 * ask; for (const q of [0, 1]) { m.arms[q].push([glad, story.cheer(P.munna, q, t)]); b.arms[q].push([glad, HAATH.clap(P.nani, q, t)]); } m.face.laugh = Math.max(m.face.laugh * (1 - ask), 0.9 * glad); m.face.glad = Math.max(m.face.glad * (1 - ask), 0.7 * glad); m.hopY = Math.max(m.hopY ?? 0, glad ? 0.06 * glad * Math.abs(Math.sin((t - W) * 5.2)) * (1 - after(t, W + LAND + 2.2, 0.5)) : 0);
  }
  #stand(i, t) { const R = this.round, E = this.yours, W = this.right, n = R.pairs.length, mine = i === R.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = pop(t, E + RISE + i * 0.13, 0.5), leave = after(t, mine ? W + LAND - 0.1 : W + 0.05, 0.35), sink = after(t, miss, 0.45), card = this.cards[i], shake = t > miss ? 0.025 * Math.sin((t - miss) * 26) * Math.exp(-(t - miss) * 5) : 0; return { x: (i - (n - 1) / 2) * CARD.apart + shake, y: CARD.y - 0.2 * (1 - clamp01(up)) - 0.03 * sink, z: CARD.z - 0.10 * sink, size: up * (1 - leave) * (1 - 0.14 * sink) * (1 + 0.05 * card.warm), sink, warm: card.warm, big: mine ? during(t, W, W + 0.6, 0.15) : 0 }; }

  /** Each frame, after `lay`. `head`: the middle of the old one's head. */
  show(t, sec, clock, lang, head, worn) {
    this.halo.begin(); this.fire.begin(); const R = this.round, E = this.yours, W = this.right, on = Boolean(R) && t > E;
    for (const card of this.cards) { const { i, group, glow, hit } = card, has = on && i < R.pairs.length, c = has ? this.#stand(i, t) : null; card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, sec * 9); group.visible = has && c.size > 0.01; if (!group.visible) continue; group.position.set(c.x, c.y, c.z); group.scale.setScalar(c.size); if (hit.object3D) hit.object3D.position.copy(group.position).applyMatrix4(this.root.matrixWorld); const shine = Math.max(card.warm, c.big); glow.visible = shine > 0.02; glow.material.opacity = shine; if (shine > 0.02) this.halo.add([c.x, c.y, c.z - 0.06], [1.0, 1.0], [1, 0.69, 0.18, 0.55 * shine]); }
    { const k = on ? after(t, E + 0.45, 0.4) * (1 - after(t, W + LAND - 0.15, 0.15)) : 0, h = this.home; this.slot.visible = k > 0.02; if (k > 0.02) { this.slot.position.set(h.x + h.wide / 2, h.y + 0.004, h.z); this.slot.scale.set(h.wide - 0.02, h.size, 1); this.slot.material.opacity = k * (0.72 + 0.28 * Math.sin(t * 4)); this.halo.add([h.x + h.wide / 2, h.y + h.size / 2, h.z - 0.05], [h.wide * 1.5, h.size * 1.7], [1, 0.72, 0.25, 0.32 * k * (0.75 + 0.25 * Math.sin(t * 4))]); } }
    /* the drops under the beam: one for every round that is over */ Object.keys(this.rounds).forEach((key, n) => { const r = Number(key), age = this.i > r ? 9 : this.i === r ? t - W - LAND : -1, k = smooth(age / 0.5), m = this.drops[n], s = m.material; s.color.copy(this.pale).lerp(m.hue, k); s.emissive.copy(m.hue).multiplyScalar(k * (0.50 + 0.12 * Math.sin(clock * 1.7 + n * 2))); m.rotation.z = 0.05 * Math.sin(clock * 1.1 + n) + (age > 0 && age < 3 ? 0.5 * Math.exp(-age * 1.6) * Math.sin(age * 9) : 0); if (k > 0.02) this.halo.add([m.position.x, m.position.y - 0.10, m.position.z + 0.03], [0.34, 0.34], [m.hue.r, m.hue.g, m.hue.b, 0.55 * k]); });
    this.#talk(on ? t : -1, lang, head, worn);
    if (on && t > W + LAND) { const h = this.home, q = t - W - LAND; for (let i = 0; i < 46 && q < 1.6; i += 1) { const life = 0.9 + 0.6 * some(i, 1), k = q / life; if (k >= 1) continue; const a = i * 2.399963, far = (0.22 + 0.5 * some(i, 2)) * (1 - (1 - k) ** 3), s = (0.06 + 0.05 * some(i, 3)) * Math.min(1, k * 9) * (1 - 0.45 * k); this.fire.add([h.x + h.wide / 2 + Math.cos(a) * far * 1.3, h.y + h.size / 2 + Math.sin(a) * far * 0.8 + 0.12 * k * k, h.z + 0.14], [s, s], [[1, 0.65, 0.1], [1, 0.85, 0.45], [1, 0.5, 0.3]][i % 3].concat((1 - k) ** 1.1)); } if (!this.rang && q < 0.4) { this.rang = true; this.sound.play('chime'); } }
    this.halo.end(); this.fire.end();
  }
  /** What stands in the bubble at second `t`. */
  #line(t) { const W = this.right, X = this.wrong, one = this.says[this.lang] ?? this.says.en; if (t < 0) return null; if (t >= W) return { text: one.yes, from: W + 0.1, to: this.long - 0.4 }; return t >= X && t < X + 2.0 ? { text: one.wrong, from: X + 0.1, to: X + 2.0 } : { text: one.ask, from: (t >= X ? X + 2.0 : this.yours) + 0.15, to: Infinity }; }
  #talk(t, lang, head, worn) {
    this.lang = lang; const line = this.#line(t), { mesh } = this.bubble, face = letters(lang), at = worn ? TALK_WORN : TALK; mesh.visible = false; if (!line || (face && !face.ready)) return; const k = pop(t, line.from, 0.34) * (1 - after(t, line.to - 0.16, 0.16)); if (k <= 0.01) return; const tail = Math.max(-0.3, Math.min(0.3, head[0] * (at.z - 0.5) / (head[2] - 0.5) - at.x)), says = `${lang}|${line.text}`; if (this.bubble.says !== says) { this.bubble.says = says; this.#draw(line.text, tail, lang); } mesh.visible = true; mesh.scale.setScalar(k); mesh.position.set(at.x + tail * (1 - k), at.y + (TALK.tall / 2) * k, at.z);
  }
  #draw(text, tail, lang) {
    const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, foot = 70; c.clearRect(0, 0, W, H); const set = fit(c, text, lang, W - 130, 126); if (!set) return; const w = Math.max(420, set.wide + 110), h = set.step * set.lines.length + 64, tx0 = W / 2 + (tail * W) / TALK.wide, x = (W - w) / 2, y = H - foot - h, tx = Math.max(x + 90, Math.min(x + w - 90, tx0)), tip = tx + 26; c.lineWidth = 13; c.strokeStyle = '#b9742c'; c.fillStyle = '#fbf0d8'; c.lineJoin = 'round';
    const wedge = () => { c.beginPath(); c.moveTo(tx - 44, y + h - 12); c.lineTo(tip, H - 10); c.lineTo(tx + 44, y + h - 12); c.closePath(); }, plate = () => { const r = 56, X = x + w, Y = y + h; c.beginPath(); c.moveTo(x + r, y); c.arcTo(X, y, X, Y, r); c.arcTo(X, Y, x, Y, r); c.arcTo(x, Y, x, y, r); c.arcTo(x, y, X, y, r); c.closePath(); }; wedge(); c.stroke(); plate(); c.stroke(); c.fill(); wedge(); c.fill();
    c.font = set.font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = '#3a2316'; c.lineWidth = set.own ? set.size * 0.055 : 0; const first = y + h / 2 - (set.step * (set.lines.length - 1)) / 2 + set.size * (set.own ? 0.33 : 0.35); set.lines.forEach((l, i) => { c.fillText(l, x + w / 2, first + i * set.step); if (set.own) c.strokeText(l, x + w / 2, first + i * set.step); }); map.needsUpdate = true;
  }
  remove() { for (const c of this.cards) { c.hit.remove(); c.glow.material.dispose(); } for (const g of this.shapes) g.dispose(); for (const d of this.drops) d.material.dispose(); this.slot.material.dispose(); this.gold.dispose(); this.bubble.map.dispose(); this.bubble.mesh.geometry.dispose(); this.bubble.mesh.material.dispose(); for (const s of [this.halo, this.fire]) { s.mesh.geometry.dispose(); s.mesh.material.dispose(); } this.dots.dispose(); this.stars.dispose(); this.root.removeFromParent(); void HUE; }
}
