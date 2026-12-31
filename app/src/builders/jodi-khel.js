/**
 * The game of "Count and match" (jodi.js; khel: game). After five steps a short question is written, never spoken, and three cards hang in one straight row: a large
 * figure, or a picture of the thing itself, and one word. The right one lights a paper lantern on the bough of the gulmohar: five questions, five lanterns.
 *
 * A card that does not fit shakes its head, grows pale and steps back; the others can still be chosen. Nobody has to play: the right card lights by itself before the
 * step is over. While it is asked, nothing in the garden shows or says the answer (`hush` in jodi-acts.js).
 *
 * ONE thing is remembered: which cards were chosen in this step, and at which second. It is forgotten when the step changes or begins again; all the rest is a sum of the
 * second and those choices. Letters are drawn on a canvas in plain colour, so that the browser shapes Hindi, Marathi and Odia; glows are numbers, never a canvas gradient
 * (Safari). Every sentence comes from GAME in tools/build/countmatch.js. The pictures: textures/jodi_things.webp (tools/build/jodi-cards.js).
 */
import { glowStar, softDot, sprites } from './finish-kit.js';
import { Heap, tint } from './jodi-heap.js';
import { TAU, after, clamp01, during, mix, picture, quiet, smooth, some } from './jodi-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** The right card lights by itself so long before the end; the cards come up, and can be chosen, so long after the turn has begun (seconds). */
const BY_ITSELF = 4.5, RISE = 0.7, OPEN = 1.35;
/** When the light leaves the card, and how long it flies to its lantern. */
const FLY = 0.35, FLIGHT = 1.2;
/** Where the middle card is, how far apart they are, how large; and the question over them. `low`: for the children on their chairs, whose heads are high. */
const FLAT = { x: 0, y: 1.905, z: -1.28, gap: 0.70, size: 0.94, ask: 2.335, words: 0.88 }, HIGH_UP = { x: 0, y: 2.055, z: -1.28, gap: 0.62, size: 0.80, ask: 2.405, words: 0.76 }, LENS = { x: 0, y: 2.02, z: -1.9, gap: 0.70, size: 0.94, ask: 2.46, words: 0.90 };
const WIDE = 0.60, TALL = 0.42, LABEL = 0.17, INK = '#4a2211', PAPER = '#fff6e0', DIGIT = '#c5281f', GROUND = ['#cfe3d6', '#f6dcae', '#cddfea'], SHEET = 1.6, HIGH = 0.45, PICTURES = 3;
const LAMPS = [[-0.42, -0.150], [-0.21, -0.215], [0, -0.165], [0.21, -0.225], [0.42, -0.155]], HUES = ['#ff9a5a', '#ffd061', '#ff8f9a', '#a9d86f', '#7fcfd8'];
const A = new THREE.Vector3(), B = new THREE.Vector3();

/* ---------------------------------------------------------------- letters */
const faces = {}, FONT = { hi: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['JaduOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) { const [name, file] = FONT[lang] ?? []; if (!name) return null; return (faces[name] ??= (() => { const f = { ready: false }; new FontFace(name, `url(lib/fonts/${file})`).load().then((x) => { document.fonts.add(x); }).catch((e) => console.error('[jodi] could not load letters', e)).finally(() => { f.ready = true; }); return f; })()); }
function page(w, h, wide, tall, order) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); mesh.renderOrder = order; return { canvas, map, mesh, c: canvas.getContext('2d') }; }
const fontOf = (lang, px) => { const own = FONT[lang]?.[0]; return own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; };
/** The size at which `text` fits on one line of `w`, never larger than `most`. */
const fits = (c, text, lang, w, most) => { c.font = fontOf(lang, 100); return Math.min(most, (w / Math.max(1, c.measureText(text).width)) * 100); };
function write(c, text, lang, px, x, y, color) { const own = FONT[lang]; c.font = fontOf(lang, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = color; c.lineJoin = 'round'; c.lineWidth = px * 0.055; const yy = y + px * (own ? 0.33 : 0.35); c.fillText(text, x, yy); if (own) c.strokeText(text, x, yy); }
/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
const plain = (more = {}) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more });

export class Khel {
  /** `rounds`: the numbers of the steps that ask; `stuff`: the material of the garden's heap, for the bough. */
  constructor({ el, root, rounds, stuff }) {
    this.el = el; this.root = new THREE.Group(); root.add(this.root); this.rounds = rounds; this.number = 0; this.last = 0; this.picks = []; this.cards = []; this.sounds = [];
    this.fire = sprites(90, glowStar(), { glow: 0.3, order: 13 }); this.halo = sprites(40, softDot(), { glow: 0.45, order: 12 }); this.root.add(this.fire.mesh, this.halo.mesh);
    this.map = picture('jodi_things.webp'); this.ask = page(1536, 432, SHEET, HIGH, 11); this.ask.mesh.visible = false; this.root.add(this.ask.mesh); this.ask.says = ''; this.build(); this.lamps(stuff); for (const l of ['hi', 'mr', 'or']) letters(l);
  }
  get ready() { return Boolean(this.map.userData.ready) && Object.values(faces).every((f) => f.ready); }
  build() {
    const board = round(WIDE + 0.05, TALL + LABEL + 0.07, 0.06), photo = round(WIDE - 0.01, TALL, 0.045), rim = round(WIDE + 0.11, TALL + LABEL + 0.13, 0.085);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), plate = quiet(new THREE.Mesh(board, plain({ color: PAPER }))), ground = quiet(new THREE.Mesh(photo, plain({ color: GROUND[i] }))), face = quiet(new THREE.Mesh(photo.clone(), plain({ map: this.map }))), digit = page(400, 400, TALL, TALL, 10), text = page(768, 218, WIDE, WIDE * 218 / 768, 10), glow = quiet(new THREE.Mesh(rim, plain({ color: '#ffb92a' })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = -LABEL / 2; ground.position.z = 0.004; face.position.z = 0.006; digit.mesh.position.z = 0.008; text.mesh.position.set(0, -TALL / 2 - LABEL / 2, 0.008); glow.position.set(0, -LABEL / 2, -0.008); glow.renderOrder = 8; plate.renderOrder = 9; ground.renderOrder = 9.5; face.renderOrder = 10; group.add(glow, plate, ground, face, digit.mesh, text.mesh); group.visible = false; this.root.add(group);
      const card = { i, group, plate, ground, face, digit, text, glow, warm: 0, over: new Set(), says: '', of: null }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: WIDE + 0.04, height: TALL + LABEL + 0.06, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const m = box.getObject3D('mesh'); if (!m || m.userData.only) return; const raycast = m.raycast; m.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(m, ray, hits); }; m.userData.only = true; m.castShadow = m.receiveShadow = m.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** A bough of the gulmohar that bends into the picture, upper right, with the lanterns of the right answers; six-sided paper, a flame inside. */
  lamps(stuff) {
    const G = this.bough = new THREE.Group(), h = new Heap(), bark = (a, b) => tint('#54422f', '#a08d74', 0.35 + 0.3 * Math.sin(b * TAU * 3 + a * 40)); h.bar([[1.25, 0.34, -0.1], [0.75, 0.13, 0], [0.2, 0.05, 0.02], [-0.35, 0.03, 0], [-0.86, -0.05, 0]], (a, b) => mix(0.036, 0.009, a) * (1 + 0.08 * Math.sin(b * TAU * 3 + a * 30)), bark, { rows: 34, across: 9, trait: [0.96, 0, 0, 0], wood: [2, 5] });
    for (let i = 0; i < 9; i += 1) { const x = 0.95 - i * 0.215, y = 0.05 + 0.17 * clamp01(x / 1.1) ** 2, up = i % 2 ? 1 : 0.6; const p = [x, y, 0.01], d = [-0.55 + 0.3 * some(i, 3), up * 0.62, 0.15]; h.bar([p, [p[0] + d[0] * 0.30, p[1] + d[1] * 0.30, 0.03]], 0.0035, tint('#6f7a3a'), { rows: 3, across: 4 }); for (let k = 0; k < 9; k += 1) for (const s of [1, -1]) { const q = (k + 1.5) / 11; h.leaf([p[0] + d[0] * 0.33 * q, p[1] + d[1] * 0.33 * q, 0.01 + 0.02 * q], [s * -d[1] * 1.3 + d[0] * 0.5, s * d[0] * 1.3 + d[1] * 0.5, 0.1], [0, 0.2, 1], 0.085 * Math.sin(Math.PI * (0.25 + 0.6 * q)), 0.021, tint('#4c6a2a', '#8f9c46', some(i * 9 + k, 5)), { sway: 0.25, net: [2, 1] }); } }
    for (const [x, y] of [[0.72, 0.02], [-0.22, 0.07], [0.30, 0.16]]) for (let k = 0; k < 14; k += 1) { const a = k * 2.4, r = 0.034 * Math.sqrt(k); h.leaf([x + Math.cos(a) * r, y + Math.sin(a) * r, 0.05], [Math.cos(a), Math.sin(a), 0.5], [0, 0, 1], 0.040, 0.030, tint('#b3230f', '#ee5a2c', some(k, 7)), { bend: 0.2, sway: 0.2, thin: 0.4, net: [2, 1] }); }
    for (const [x, y] of LAMPS) h.bar([[x, 0.045 + 0.06 * clamp01(x), 0.004], [x, y + 0.078, 0.004]], 0.0022, tint('#5a3a1e'), { rows: 1, across: 4 }); G.add(h.mesh(stuff, false));
    this.lit = LAMPS.map(([x, y], n) => { const l = new Heap(), hue = new THREE.Color(HUES[n]), prof = [[0.030, 0.082], [0.052, 0.050], [0.058, 0], [0.052, -0.050], [0.030, -0.082]]; l.net(4, 6, (a, b) => { const [r, yy] = prof[Math.round(a * 4)], w = b * TAU; return [Math.sin(w) * r, yy, Math.cos(w) * r]; }, (a) => { const k = 1 - Math.abs(a * 2 - 1.15) ** 1.6 * 0.55; return [hue.r * k + 0.22 * k, hue.g * k + 0.12 * k, hue.b * k]; }); const m = l.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide }), false); m.userData.receiveShadow = m.receiveShadow = false; m.position.set(x, y, 0.004); const cap = new Heap(); for (const e of [1, -1]) cap.block([0, e * 0.086, 0], [0.064, 0.012, 0.064], tint('#7a3a1c'), { round: 0.005 }); const c = cap.mesh(stuff, false); m.add(c); G.add(m); return m; });
    G.visible = false; this.root.add(G);
  }

  /** Look at the clock, before anybody is moved. */
  see(number, step, t, lang, worn) {
    if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = false; this.cards.forEach((c) => c.over.clear()); this.hush(); }
    Object.assign(this, { number, step, lang, worn, game: step.game?.[lang] ?? step.game?.en, last: t, yours: step.yours?.[lang] ?? step.yours?.en ?? 1e6, long: step.length, itself: step.length - (step.alone ?? BY_ITSELF) }); this.playing = step.game?.right !== undefined;
    if (this.playing && !this.won && t >= this.itself) this.picks.push({ i: step.game.right, at: this.itself, right: true, alone: true });
  }
  get won() { return this.picks.find((p) => p.right) ?? null; }
  /** The second of the right choice, and of the last card that did not fit: Infinity while there is none. */
  get right() { return this.won?.at ?? Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  open(i) { const t = this.last; return this.playing && !this.won && t > this.yours + OPEN && t < this.itself && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.6; }
  choose(i) { if (this.open(i)) this.picks.push({ i, at: this.last, right: i === this.step.game.right }); }
  get where() { return this.worn ? LENS : this.step?.act === 'chairs' ? HIGH_UP : FLAT; }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }
  /** What people do about it: `ask` while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.5, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.1, W + 2.9, 0.3, 0.6) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }

  /** Each frame. `all`: how far the bough is in the picture with every lantern lit (the last step), 0 to 1; `warm`: all is drawn once, unseen, while the lesson gets ready. */
  show(t, dt, all = 0) {
    this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours, before = this.rounds.filter((n) => n < this.number).length, now = this.playing ? this.rounds.indexOf(this.number) : -1; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t);
    const { fov, aspect } = this.el.sceneEl.camera, half = 1.5 * Math.tan((fov * Math.PI) / 360) * aspect, G = this.bough, come = own ? Math.max(after(t, this.yours + 0.2, 0.9), all) : all; G.visible = come > 0.01;
    if (G.visible) { /* between the third card and the edge of the picture, however wide that is */ const s = this.worn ? 1.0 : Math.min(1, Math.max(0.5, (half - 0.10 - 1.07) / 0.98)); if (this.worn) G.position.set(1.97 + 0.7 * (1 - come), 2.62 + 0.8 * (1 - come), -2.5); else G.position.set(1.07 + 0.50 * s + 0.4 * (1 - come), 2.235 + 0.75 * (1 - come), -1.30); G.scale.setScalar(s * 0.92); G.rotation.z = 0.02 * Math.sin(this.last * 0.8) + 0.12 * (1 - come);
      this.lit.forEach((m, n) => { const k = n < before || all > 0 ? 1 : n === now ? after(t, W + FLY + FLIGHT - 0.1, 0.4) : 0; m.visible = k > 0.01; if (!m.visible) return; m.scale.setScalar(k * (1 + 0.22 * during(t, W + FLY + FLIGHT, W + FLY + FLIGHT + 0.6, 0.2) * (n === now ? 1 : 0))); m.rotation.set(0.05 * Math.sin(this.last * 1.3 + n), 0.5 + n, 0.06 * Math.sin(this.last * 1.1 + n * 1.7)); A.copy(m.position).applyEuler(G.rotation).multiplyScalar(G.scale.x).add(G.position); this.halo.add(A.x, A.y, A.z - 0.03, 0.34 * s * k, 0.34 * s * k, HUES[n], 0.40 * k * come * (1 + 0.08 * Math.sin(this.last * 3 + n))); }); }
    if (this.playing && t > W) { const big = !this.won.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 34 : 24, 0.36); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      /* the light goes from the card to its lantern in a low bow, a few grains behind it */ const lamp = this.lit[now]; if (lamp) { B.copy(lamp.position).multiplyScalar(G.scale.x).add(G.position); for (let i = 7; i >= 0; i -= 1) { const q = (t - W - FLY) / FLIGHT - i * 0.03; if (q <= 0 || q > 1) continue; const e = smooth(q), f = 1 - i / 8, s = (i ? 0.05 * f : 0.12); this.halo.add(mix(A.x, B.x, e), mix(A.y, B.y, e) + 0.16 * Math.sin(Math.PI * e), mix(A.z, B.z, e) + 0.05, s * 1.8, s * 1.8, HUES[now], 0.75 * f); this.fire.add(mix(A.x, B.x, e), mix(A.y, B.y, e) + 0.16 * Math.sin(Math.PI * e), mix(A.z, B.z, e) + 0.06, s, s, '#ffe39a', f, t * 3); } this.burst(t - W - FLY - FLIGHT, B, 12, 0.14); } }
    this.fire.end(); this.halo.end();
  }
  card(card, t, dt) {
    const { i, group, plate, ground, face, digit, text, glow } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i], miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity;
    const rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.2, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.6, 0.2) : 0; card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9);
    const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave), y = cy + (LABEL / 2) * P.size - 0.02 * sink - 0.02 * big + 0.004 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.05 * sink + 0.02 * big; group.visible = clear > 0.01;
    group.position.set(cx, y, z); /* one that does not fit shakes its head, kindly, and grows pale */ group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.12 * sink) * (1 + 0.03 * card.warm + 0.03 * big)); if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - LABEL * 0.5 * P.size, z); card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; plate.material.opacity = clear; const pale = clear * mix(1, 0.34, sink), number = typeof f === 'number'; for (const m of [ground, face, digit.mesh, text.mesh]) m.material.opacity = pale; digit.mesh.visible = ground.visible = number; face.visible = !number; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; if (number) { const { c, canvas, map } = digit; c.clearRect(0, 0, 400, 400); c.font = '800 370px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.strokeStyle = PAPER; c.lineWidth = 34; c.strokeText(String(f), 200, 332); c.strokeStyle = c.fillStyle = DIGIT; c.lineWidth = 8; c.fillText(String(f), 200, 332); c.strokeText(String(f), 200, 332); void canvas; map.needsUpdate = true; } else { const k = ['chair', 'bone', 'nest'].indexOf(f), uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let q = 0; q < uv.count; q += 1) uv.setXY(q, (k + was.getX(q)) / PICTURES, was.getY(q)); uv.needsUpdate = true; } }
    const word = this.game.names[i], says = `${this.lang}|${word}`, ink = letters(this.lang); if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, px = Math.min(...this.game.names.map((n) => fits(c, n, this.lang, canvas.width - 60, 148))); c.clearRect(0, 0, canvas.width, canvas.height); write(c, word, this.lang, px, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, G = this.game; if (!G || !this.playing) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: Math.min(W + 2.9, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.0 ? { text: G.wrong, from: X + 0.1, to: X + 2.0 } : { text: G.ask, from: t >= X ? X + 2.0 : E + 0.5, to: Infinity }; }
  talk(t) {
    const line = this.line(t), { mesh, c, canvas, map } = this.ask, ink = letters(this.lang); mesh.visible = false; if (!line || (ink && !ink.ready)) return; const k = pop(t, line.from, 0.38) * (1 - after(t, line.to - 0.16, 0.16)); if (k <= 0.01) return; const says = `${this.lang}|${line.text}`, P = this.where;
    if (this.ask.says !== says) { this.ask.says = says; const W = canvas.width, H = canvas.height, px = fits(c, line.text, this.lang, W - 190, 116); c.clearRect(0, 0, W, H); c.font = fontOf(this.lang, px); const w = Math.max(480, c.measureText(line.text).width + 130), h = px * (ink ? 1.75 : 1.6), x = (W - w) / 2, y = (H - h) / 2, r = 64; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.lineWidth = 14; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.stroke(); c.fill(); write(c, line.text, this.lang, px, W / 2, H / 2, INK); map.needsUpdate = true; }
    mesh.visible = true; mesh.scale.setScalar(k * P.words); mesh.position.set(P.x, P.ask, P.z);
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
  /** A cup that is set down on its saucer. */
  clink(at) { this.bells(at, [2350, 3120], 0.022, 0.035, 0.22); }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; }
  remove() { this.hush(); for (const c of this.cards) { c.hit.remove(); c.digit.map.dispose(); c.text.map.dispose(); } this.ask.map.dispose(); this.map.dispose(); for (const many of [this.fire, this.halo]) { many.mesh.removeFromParent(); many.dispose(); } }
}
