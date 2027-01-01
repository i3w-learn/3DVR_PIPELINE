/**
 * The game of "Birds and their nests" (tinka.js; khel: game). After five steps a short question is written, never spoken ("Whose nest is this?"), and three cards hang in one straight row: a
 * photograph of a bird and its name. The bird goes on working at its nest beside them, so the answer is seen. Every right answer hangs a paper feather on the string.
 *
 * A card that does not fit shakes its head, grows pale and steps back; the others can still be chosen. Nobody has to play: the right one answers by itself before the time is over.
 *
 * ONE thing is remembered: what was chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum of the second and those
 * choices. Letters are drawn on a canvas in plain colour, so that the browser shapes Hindi, Marathi and Odia; glows are numbers, never a canvas gradient (Safari). Every sentence
 * comes from GAME in tools/build/birdnests.js. The pictures: textures/tinka_cards.webp (tools/build/tinka-cards.js). After "Action words". Registers nothing.
 */
import { glowStar, softDot, sprites } from './finish-kit.js';
import { TAU, after, clamp01, during, mix, picture, quiet, smooth, some } from './tinka-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** The right card answers by itself so long before the end; the cards come up, and can be chosen, so long after the turn has begun (seconds). */
const BY_ITSELF = 2.7, RISE = 0.5, OPEN = 0.7;
/** When the light leaves the card, and how long it flies to the string. */
const FLY = 0.35, FLIGHT = 1.1;
/** "Show me": how long each of the three lasts, from when one can touch, when it answers itself (seconds). */
export const TURN = 5.8, MAY = 0.7, SELF = 4.0;
/** On a flat screen: parts of the picture, and how many of its 720 lines one measure is high. In a headset: metres of the room. */
const FLAT = { x: 0.665, gap: 0.178, y: 0.385, size: 318, ask: 0.125, words: 405, far: 1.2 }, CHICKS = { ...FLAT, x: 0.725, gap: 0.168, size: 298 }, LENS = { x: 0, y: 1.70, z: -1.75, gap: 0.62, size: 0.90, ask: 2.10, words: 0.88, line: 2.46 };
/** In a headset the cards hang where they hide neither the nest nor its bird: over the hole and before the wall, or low on the right over the water. */
const LENSES = { sparrow: { x: 0.06, y: 1.53, z: -1.0, gap: 0.345, size: 0.50, ask: 1.755, words: 0.50, line: 1.93 }, weaver: { x: 0.66, y: 0.44, z: -1.75, gap: 0.51, size: 0.74, ask: 0.765, words: 0.72, line: 0.12 }, woodpecker: { x: 0.67, y: 0.44, z: -1.75, gap: 0.51, size: 0.74, ask: 0.765, words: 0.72, line: 0.12 }, pigeon: { x: 0.05, y: 1.84, z: -1.28, gap: 0.42, size: 0.61, ask: 2.115, words: 0.60, line: 2.3 }, chicks: { x: 0.0, y: 1.66, z: -1.05, gap: 0.36, size: 0.52, ask: 1.895, words: 0.52, line: 2.1 } };
const WIDE = 0.60, TALL = 0.42, LABEL = 0.17, INK = '#4a2211', PAPER = '#fff6e0', GROUND = ['#cfe3d6', '#f6dcae', '#cddfea'], SHEET = 1.6, HIGH = 0.45, COLS = 4, ROWS = 3, FEET = 8;
export const ACTS = ['sparrow', 'crow', 'weaver', 'eagle', 'woodpecker', 'tailorbird', 'pigeon', 'food', 'shoe', 'ball'];
const HUES = ['#ff7a45', '#ffc531', '#ff6f8d', '#86c74a', '#4fbcd0', '#a07be0', '#ff9a3c', '#58b98a'];
const A = new THREE.Vector3(), B = new THREE.Vector3();

/* ---------------------------------------------------------------- letters */
const faces = {}, FONT = { hi: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['JaduOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) { const [name, file] = FONT[lang] ?? []; if (!name) return null; return (faces[name] ??= (() => { const f = { ready: false }; new FontFace(name, `url(lib/fonts/${file})`).load().then((x) => { document.fonts.add(x); }).catch((e) => console.error('[tinka] could not load letters', e)).finally(() => { f.ready = true; }); return f; })()); }
function page(w, h, wide, tall, order) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); mesh.renderOrder = order; return { canvas, map, mesh, c: canvas.getContext('2d') }; }
const fontOf = (lang, px) => { const own = FONT[lang]?.[0]; return own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; };
/** The size at which `text` fits on one line of `w`, never larger than `most`. */
const fits = (c, text, lang, w, most) => { c.font = fontOf(lang, 100); return Math.min(most, (w / Math.max(1, c.measureText(text).width)) * 100); };
function write(c, text, lang, px, x, y, color) { const own = FONT[lang]; c.font = fontOf(lang, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = color; c.lineJoin = 'round'; c.lineWidth = px * 0.055; const yy = y + px * (own ? 0.33 : 0.35); c.fillText(text, x, yy); if (own) c.strokeText(text, x, yy); }
/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
const plain = (more = {}) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more });

export class Khel {
  /** `rounds`: the numbers of the steps that ask. */
  constructor({ el, root, rounds }) {
    this.el = el; this.root = new THREE.Group(); root.add(this.root); this.rounds = rounds; this.number = -1; this.eye = [0, 1.12, 0]; this.last = 0; this.picks = []; this.cards = []; this.sounds = [];
    this.fire = sprites(90, glowStar(), { glow: 0.3, order: 13 }); this.halo = sprites(40, softDot(), { glow: 0.45, order: 12 }); this.root.add(this.fire.mesh, this.halo.mesh);
    this.map = picture('tinka_cards.webp'); this.ask = page(1536, 432, SHEET, HIGH, 11); this.ask.mesh.visible = false; this.root.add(this.ask.mesh); this.ask.says = ''; this.build(); this.string(); for (const l of ['hi', 'mr', 'or']) letters(l);
  }
  get ready() { return Boolean(this.map.userData.ready) && Object.values(faces).every((f) => f.ready); }
  build() {
    const board = round(WIDE + 0.05, TALL + LABEL + 0.07, 0.06), photo = round(WIDE - 0.01, TALL, 0.045), rim = round(WIDE + 0.11, TALL + LABEL + 0.13, 0.085);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), plate = quiet(new THREE.Mesh(board, plain({ color: PAPER }))), ground = quiet(new THREE.Mesh(photo, plain({ color: GROUND[i] }))), face = quiet(new THREE.Mesh(photo.clone(), plain({ map: this.map }))), text = page(768, 218, WIDE, WIDE * 218 / 768, 10), glow = quiet(new THREE.Mesh(rim, plain({ color: '#ffb92a' })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = -LABEL / 2; ground.position.z = 0.004; face.position.z = 0.006; text.mesh.position.set(0, -TALL / 2 - LABEL / 2, 0.008); glow.position.set(0, -LABEL / 2, -0.008); glow.renderOrder = 8; plate.renderOrder = 9; ground.renderOrder = 9.5; face.renderOrder = 10; group.add(glow, plate, ground, face, text.mesh); group.visible = false; this.root.add(group);
      const card = { i, group, plate, ground, face, text, glow, warm: 0, over: new Set(), says: '', of: null }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: WIDE + 0.04, height: TALL + LABEL + 0.06, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const m = box.getObject3D('mesh'); if (!m || m.userData.only) return; const raycast = m.raycast; m.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(m, ray, hits); }; m.userData.only = true; m.castShadow = m.receiveShadow = m.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** A string on which paper feathers hang, one for every right answer, cut out of coloured paper. */
  string() {
    const G = this.line_ = new THREE.Group(), sole = new THREE.Shape(); sole.moveTo(-0.004, -0.074); sole.bezierCurveTo(-0.006, -0.052, -0.030, -0.040, -0.028, -0.008); sole.bezierCurveTo(-0.026, 0.026, -0.008, 0.050, 0.008, 0.060); sole.bezierCurveTo(0.030, 0.034, 0.032, 0.002, 0.024, -0.020); sole.bezierCurveTo(0.018, -0.040, 0.006, -0.050, 0.004, -0.074); const slit = new THREE.Path(); slit.moveTo(-0.0015, -0.050); slit.lineTo(0.0015, -0.050); slit.lineTo(0.0075, 0.036); slit.lineTo(0.0050, 0.036); sole.holes.push(slit); const g = this.footShape = new THREE.ShapeGeometry([sole], 8); g.translate(0, -0.072, 0); const big = this.footEdge = new THREE.PlaneGeometry(0.105, 0.165).translate(0, -0.078, 0), card = new THREE.Shape(); void big; card.moveTo(-0.050, 0); for (const [x, y] of [[0.050, 0], [0.050, -0.158], [-0.050, -0.158]]) card.lineTo(x, y);
    this.prints = Array.from({ length: FEET }, (_, n) => { const m = new THREE.Group(), paper = quiet(new THREE.Mesh(this.footEdge, plain({ color: '#fffaf0' }))), foot = quiet(new THREE.Mesh(g, plain({ color: HUES[n] }))), peg = quiet(new THREE.Mesh(this.pegShape ??= new THREE.PlaneGeometry(0.014, 0.034), plain({ color: '#8a5a30' }))); foot.position.z = 0.002; if (n % 2) foot.scale.x = -1; peg.position.z = 0.003; paper.renderOrder = 9; foot.renderOrder = 10; peg.renderOrder = 11; m.add(paper, foot, peg); m.userData.parts = [paper, foot, peg]; G.add(m); return m; });
    const n = 24, at = [], index = []; for (let i = 0; i <= n; i += 1) { const x = (i / n - 0.5) * 1.12, y = this.sag(x); at.push(x, y + 0.0032, 0, x, y - 0.0032, 0); if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); } const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); l.setIndex(index); const cord = this.cord = quiet(new THREE.Mesh(l, plain({ color: '#f6e7c4', side: THREE.DoubleSide }))); cord.renderOrder = 8; G.add(cord); G.visible = false; this.root.add(G);
  }
  sag(x) { return -0.055 * (1 - (x / 0.56) ** 2); }
  /** Where print `n` hangs, in the room. */
  hangs(n, out) { if (this.goal) return out.copy(this.goal); const x = -0.49 + n * 0.14; return out.set(x, this.sag(x) - 0.07, 0.01).multiplyScalar(this.line_.scale.x).add(this.line_.position); }
  /** How many right answers there have been before step `i`: those of the cards. */
  before(i) { return this.rounds.filter((n) => n < i).length; }

  /** Look at the clock, before anybody is moved. */
  see(number, step, t, lang, worn, eye, seen) {
    if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = new Set(); this.cards.forEach((c) => c.over.clear()); this.hush(); }
    Object.assign(this, { number, step, lang, worn, eye, seen, game: step.game?.words?.[lang] ?? step.game?.words?.en, last: t, yours: step.yours?.[lang] ?? step.yours?.en ?? 1e6, long: step.length, itself: step.length - BY_ITSELF }); this.playing = step.game?.right !== undefined; this.shows = step.show ?? null;
    if (this.playing && !this.won && t >= this.itself) this.picks.push({ i: step.game.right, at: this.itself, right: true, alone: true });
    if (this.shows) this.shows.forEach((q, n) => { const at = this.yours + n * TURN + SELF; if (t >= at && !this.picks.some((p) => p.turn === n && p.right)) this.picks.push({ turn: n, who: q.who, at, right: true, alone: true }); });
  }
  /** Which of the three turns of "Show me" it is, and how it stands: { n, from, who, right: the second of the right answer, miss, no, glad }. */
  now(t = this.last) { if (!this.shows || t < this.yours) return null; const n = Math.min(this.shows.length - 1, Math.floor((t - this.yours) / TURN)), from = this.yours + n * TURN, q = this.shows[n], won = this.picks.find((p) => p.turn === n && p.right)?.at ?? Infinity, miss = this.picks.filter((p) => p.turn === n && !p.right).at(-1); return { n, from, who: q.who, ask: q.ask[this.lang] ?? q.ask.en, right: won, miss: miss?.who ?? null, no: miss ? during(t, miss.at, miss.at + 0.9, 0.1, 0.4) : 0, missAt: miss?.at ?? Infinity, glad: won < Infinity ? during(t, won, won + 2.0, 0.2, 0.5) : 0 }; }
  /** One of the three was touched. */
  showsMe(who) { const q = this.now(); if (!q || q.right < Infinity || this.last < q.from + MAY) return; if (!this.shows.some((s) => s.who === who)) return; this.picks.push({ turn: q.n, who, at: this.last, right: who === q.who }); }
  get won() { return this.playing ? this.picks.find((p) => p.right) ?? null : null; }
  /** The second of the right choice, and of the last card that did not fit: Infinity while there is none. */
  get right() { return this.won?.at ?? Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  open(i) { const t = this.last; return this.playing && !this.won && t > this.yours + OPEN && t < this.itself && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.6; }
  choose(i) { if (this.open(i)) this.picks.push({ i, at: this.last, right: i === this.step.game.right }); }
  get where() { return this.worn ? LENSES[this.step?.act] ?? LENS : ['chicks', 'sparrow', 'woodpecker'].includes(this.step?.act) ? CHICKS : FLAT; }
  /** From parts of the flat picture (and measures from there) to the room; `U`: metres a line of the picture is high. */
  put(u, v) { const { tall, sky, k } = this.seen, base = tall * k, F = FLAT.far; this.U = (base * F) / 720; return [(u - 0.5) * base * 1.778 * F + this.eye[0], (sky - v) * tall * F + this.eye[1], this.eye[2] - F]; }
  at(i) { const P = this.where; return this.worn ? [P.x + (i - 1) * P.gap, P.y, P.z] : this.put(P.x + (i - 1) * P.gap, P.y); }
  get scale() { return this.worn ? this.where.size : this.where.size * this.U; }
  /** What people do about it: `ask` while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.5, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.1, W + 2.9, 0.3, 0.6) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }

  /** Each frame. `all`: how far the string is in the picture by itself (the last step), 0 to 1. */
  show(t, dt, all = 0) {
    this.fire.begin(); this.halo.begin(); if (!this.worn) this.put(0, 0); const W = this.right, own = this.playing && t > this.yours, before = this.before(this.number), G = this.line_, come = 0 * all, turn = this.now(t); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, turn); G.visible = come > 0.01;
    /* the answers of this step: [which print, the second, from where] */ const got = []; if (own && W < Infinity) { const p = this.at(this.step.game.right); got.push([before, W, p, this.won.alone]); } if (this.shows) for (const p of this.picks) if (p.right && p.turn !== undefined) got.push([before + p.turn, p.at, this.figure?.(p.who) ?? [0, 1, -1.5], p.alone]);
    if (G.visible) { if (this.worn) { const q = this.where; G.position.set(q.x, q.line + 0.2 * (1 - come), q.z - 0.02); G.scale.setScalar(q.size / 0.9); } else { const [x, y, z] = this.put(this.where.x, 0.595 + 0.05 * (1 - come)); G.position.set(x, y, z); G.scale.setScalar(395 * this.U); }
      this.prints.forEach((m, n) => { const mine = got.find((q) => q[0] === n), k = n < before ? 1 : mine ? after(t, mine[1] + FLY + FLIGHT - 0.12, 0.3) : 0; m.visible = k > 0.01; if (!m.visible) return; const x = -0.49 + n * 0.14, late = mine ? t - mine[1] - FLY - FLIGHT : 9; m.position.set(x, this.sag(x) + 0.004, 0.004); m.scale.setScalar(k * (1 + 0.25 * (late > 0 ? Math.exp(-late * 3) * Math.cos(late * 12) : 0))); m.rotation.z = 0.05 * Math.sin(this.last * 1.4 + n * 1.3) + (late > 0 && late < 4 ? 0.4 * Math.sin(late * 9) * Math.exp(-late * 1.8) : 0); }); }
    for (const [n, at, from, alone] of got) { if (t < at) continue; A.set(...from); A.z += 0.06; const s = this.worn ? 1 : 620 * this.U; this.burst(t - at - 0.05, A, alone ? 22 : 32, 0.34 * s); if (!this.rang.has(n)) { this.rang.add(n); if (t - at < 0.5) this.chime(A, !alone); } this.hangs(Math.min(n, FEET - 1), B);
      for (let i = 7; i >= 0; i -= 1) { const q = (t - at - FLY) / FLIGHT - i * 0.03; if (q <= 0 || q > 1) continue; const e = smooth(q), f = 1 - i / 8, z = (i ? 0.05 * f : 0.12) * s, h = 0.16 * s * Math.sin(Math.PI * e); this.halo.add(mix(A.x, B.x, e), mix(A.y, B.y, e) + h, mix(A.z, B.z, e) + 0.03, z * 1.8, z * 1.8, HUES[n % FEET], 0.75 * f); this.fire.add(mix(A.x, B.x, e), mix(A.y, B.y, e) + h, mix(A.z, B.z, e) + 0.035, z, z, '#ffe39a', f, t * 3); } this.burst(t - at - FLY - FLIGHT, B, 12, 0.13 * s); }
    this.fire.end(); this.halo.end();
  }
  card(card, t, dt) {
    const { i, group, plate, ground, face, text, glow } = card, size = this.scale, lift = this.worn ? 1 : size, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.acts?.[i], miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity;
    const rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.2, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.6, 0.2) : 0; card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9);
    const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave), y = cy + (LABEL / 2) * size + lift * (-0.02 * sink - 0.02 * big + 0.004 * Math.sin(this.last * 1.6 + i * 1.3)), z = cz + lift * (-0.03 * sink + 0.01 * big); group.visible = clear > 0.01;
    group.position.set(cx, y, z); /* one that does not fit shakes its head, kindly, and grows pale */ group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(size * (0.5 + 0.5 * up) * (1 - 0.12 * sink) * (1 + 0.03 * card.warm + 0.03 * big)); if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - LABEL * 0.5 * size, z); card.hit.object3D.scale.setScalar(size); }
    if (!group.visible || !game) return; plate.material.opacity = clear; const pale = clear * mix(1, 0.34, sink); for (const m of [ground, face, text.mesh]) m.material.opacity = pale; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const k = ACTS.indexOf(f), uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let q = 0; q < uv.count; q += 1) uv.setXY(q, ((k % COLS) + 0.01 + 0.98 * was.getX(q)) / COLS, 1 - (Math.floor(k / COLS) + 1 - 0.01 - 0.98 * was.getY(q)) / ROWS); uv.needsUpdate = true; }
    const word = this.game.cards[i], says = `${this.lang}|${word}`, ink = letters(this.lang); if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, px = Math.min(...this.game.cards.map((n) => fits(c, n, this.lang, canvas.width - 60, 148))); c.clearRect(0, 0, canvas.width, canvas.height); write(c, word, this.lang, px, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t, turn) { if (turn) { const { n, from, right: W, missAt: X, ask } = turn, S = this.step.says[this.lang] ?? this.step.says.en, end = from + TURN - 0.1; return t >= W ? { text: S.yes[n], from: W + 0.12, to: Math.min(W + 2.6, end) } : t >= X && t < X + 1.4 ? { text: S.wrong, from: X + 0.1, to: X + 1.4 } : { text: ask, from: t >= X ? X + 1.4 : from + 0.15, to: Infinity }; } const E = this.yours, W = this.right, G = this.game; if (!G || !this.playing) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: Math.min(W + 2.9, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 1.8 ? { text: G.wrong, from: X + 0.1, to: X + 1.8 } : { text: G.ask, from: t >= X ? X + 1.8 : E + 0.4, to: Infinity }; }
  talk(t, turn) {
    const line = this.line(t, turn), { mesh, c, canvas, map } = this.ask, ink = letters(this.lang); mesh.visible = false; if (!line || (ink && !ink.ready)) return; const k = pop(t, line.from, 0.38) * (1 - after(t, line.to - 0.16, 0.16)) * (this.worn ? 1 : 1 - after(t, this.long - 1.9, 0.25)); if (k <= 0.01) return; const says = `${this.lang}|${line.text}`, P = this.where;
    if (this.ask.says !== says) { this.ask.says = says; const W = canvas.width, H = canvas.height, px = fits(c, line.text, this.lang, W - 190, 116); c.clearRect(0, 0, W, H); c.font = fontOf(this.lang, px); const w = Math.max(480, c.measureText(line.text).width + 130), h = px * (ink ? 1.75 : 1.6), x = (W - w) / 2, y = (H - h) / 2, r = 64; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.lineWidth = 14; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.stroke(); c.fill(); write(c, line.text, this.lang, px, W / 2, H / 2, INK); map.needsUpdate = true; }
    mesh.visible = true; if (this.worn) { mesh.scale.setScalar(k * P.words); mesh.position.set(P.x, P.ask, P.z); } else { mesh.position.set(...this.put(turn ? 0.785 : P.x, P.ask)); mesh.scale.setScalar(k * P.words * (turn ? 0.86 : 1) * this.U); }
  }
  /** Sparkles that fly out from one place, drift up a little, and go out. */
  burst(t, at, many, size) { if (t <= 0 || t > 1.9) return; const FIRE = ['#ffa410', '#ff8fbb', '#ffc83a', '#ffd76a', '#8fd9a2']; for (let i = 0; i < many; i += 1) { const k = t / (1.1 + 0.7 * some(i, 1)); if (k >= 1) continue; const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963, q = Math.sqrt(1 - v * v), far = (0.75 + (0.35 + 0.7 * some(i, 2)) * (1 - (1 - k) ** 3)) * size, s = (0.12 + 0.10 * some(i, 3)) * size * Math.min(1, k * 9) * (1 - 0.45 * k); this.fire.add(at.x + Math.cos(a) * q * far * 1.3, at.y + Math.sign(v) * Math.max(Math.abs(v), 0.55 - q * 0.5) * far, at.z + Math.sin(a) * q * far * 0.3, s, s, FIRE[i % 5], (1 - k) ** 1.1, t * (some(i, 4) - 0.5) * 3); } }

  /* ---- sound: made here, from where it is seen; quiet beside the voice ---- */
  volume() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  bells(at, notes, loud, apart, long) {
    try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener; out.gain.value = loud * this.volume(); pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      notes.forEach((note, i) => [[1, 1], [2.76, 0.22]].forEach(([over, k]) => { const bell = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.01 + i * apart; bell.frequency.value = note * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(k, from + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, from + long); bell.connect(g); g.connect(out); bell.start(from); bell.stop(from + long + 0.05); this.sounds.push(bell); if (this.sounds.length > 40) this.sounds.splice(0, 20); })); setTimeout(() => pan.disconnect(), (notes.length * apart + long + 0.4) * 1000);
    } catch { /* a device that cannot make the sound still has the light */ }
  }
  /** Some soft bells going up. */
  chime(at, big) { this.bells(at, [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, big ? 5 : 4), big ? 0.15 : 0.1, 0.1, 1.1); }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; }
  remove() { this.hush(); for (const c of this.cards) { c.hit.remove(); c.text.map.dispose(); } this.ask.map.dispose(); this.map.dispose(); for (const many of [this.fire, this.halo]) { many.mesh.removeFromParent(); many.dispose(); } this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.root.removeFromParent(); }
}
