/**
 * The game of "Animals of the hot desert and the cold snow" (yatra.js), and the travel book in which every right answer leaves a stamp.
 *
 * After the camel, the fox, the bear and the penguin a question comes with three round pictures in one straight row, each with one short word, so a child who cannot read can
 * play. The right one shines and flies into the book: thump, there is its stamp. One that does not fit makes a funny face, shakes its head kindly and goes; the game stays open.
 * At the end three animals ask one after another: where do I live? In the hot desert or in the cold snow? Nobody has to play: the right picture lights by itself.
 *
 * ONE thing is remembered: what was chosen in this step, and at which second. It is forgotten when the step changes or begins again. All the rest is a sum of the second of the
 * step, so a pause holds the game still. The pictures are the lesson's own (textures/yatra_cards.webp, taken by tools/build/yatra-cards.js); every word comes from GAME in
 * tools/build/desertsnow.js, written, never spoken. Letters are drawn in plain colour, so the browser shapes Hindi, Marathi and Odia. Registers nothing.
 */
import { as, finished as made, glowStar, softBox, softDot, sprites } from './finish-kit.js';
import { place } from './terrain.js';
import { after, clamp01, during, mix, pop, smooth, some } from './yatra-stuff.js';

const faces = {};
const FONT = { hi: ['YatraKhelHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['YatraKhelHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['YatraKhelOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) {
  const [name, file] = FONT[lang] ?? [];
  if (!name) return null;
  return (faces[name] ??= { ready: false, load: new FontFace(name, `url(lib/fonts/${file})`).load().then((f) => { document.fonts.add(f); faces[name].ready = true; }).catch((e) => { faces[name].ready = true; console.error('[yatra] could not load letters', e); }) });
}
/** A canvas that is a picture on a flat plate, `wide` by `tall` metres. */
function sheet(w, h, wide, tall, order) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.renderOrder = order; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return { canvas, map, mesh, c: canvas.getContext('2d') };
}
/**
 * Set a text in at most `most` lines, as large as fits in w by h and never
 * larger than `size`: lines of nearly one length. Gives { size, lines, wide, step }.
 */
function fit(c, text, lang, w, h, size, most) {
  const own = FONT[lang]?.[0], words = text.split(' ');
  const font = (px) => (own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`);
  for (let px = size; px > 10; px *= 0.95) {
    c.font = font(px);
    const step = px * (own ? 1.34 : 1.16), rows = Math.min(most, Math.floor(h / step));
    if (rows < 1) continue;
    const long = (list) => c.measureText(list.join(' ')).width;
    const wrap = (limit) => { const lines = [[]]; for (const word of words) { const line = lines[lines.length - 1]; if (line.length && long([...line, word]) > limit) lines.push([word]); else line.push(word); } return lines; };
    const full = wrap(w);
    if (full.length > rows || full.some((l) => long(l) > w)) continue;
    // The narrowest that still takes no more lines: so no word is left alone on the last one.
    let best = full;
    for (let limit = w; limit > w * 0.3; limit *= 0.96) { const l = wrap(limit); if (l.length > full.length) break; best = l; }
    // A little smaller, when that saves a word from being alone.
    if (best.length > 2 && best[best.length - 1].length === 1 && px > size * 0.84) continue;
    return { font: c.font, size: px, lines: best.map((l) => l.join(' ')), wide: Math.max(...best.map(long)), step, own };
  }
  return null;
}
function write(c, set, x, y, color) {
  c.font = set.font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.strokeStyle = color; c.lineJoin = 'round'; c.lineWidth = set.own ? set.size * 0.055 : 0;
  const first = y - (set.step * (set.lines.length - 1)) / 2 + set.size * (set.own ? 0.33 : 0.35);
  set.lines.forEach((line, i) => { c.fillText(line, x, first + i * set.step); if (set.own) c.strokeText(line, x, first + i * set.step); });
}

const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; }, FIRE = ['#ffa410', '#ff8a5c', '#ffc83a', '#7fb8ff', '#ffd76a', '#6fd9c2'];
/** The row: its middle card, how far apart, how large; in the glasses it stands nearer to the middle, where the round rim cuts nothing. */
const ROW = { x: -1.18, y: 2.10, z: -1.60, gap: 0.665, size: 1.075, ask: 0.425 }, WORN = { x: -0.72, y: 1.96, z: -1.95, gap: 0.665, size: 0.95, ask: 0.425 };
const R = 0.205, RISE = 0.5, OPEN = 1.1, FLY = 0.55, FLIGHT = 0.75, THUMP = FLY + FLIGHT, LEFT = 4.6, INK = '#4a1f16', NAMES = ['camel', 'fox', 'lizard', 'snake', 'bear', 'penguin', 'yak', 'goat', 'desert', 'snow'], A = new THREE.Vector3();
/** Where the stamps are in the open book, and which game leaves which: [picture, across, up, turned]. */
const STAMPS = { 1: ['camel', -0.40, 0.085, 0.10], 2: ['fox', -0.17, -0.02, -0.12], 6: ['bear', 0.17, 0.085, -0.08], 7: ['penguin', 0.40, -0.02, 0.12] }, LAST = [['desert', -0.36, -0.135, 0.06], ['snow', 0.20, -0.135, -0.08]];

export class Khel {
  constructor({ el, root, game }) {
    this.el = el; this.root = new THREE.Group(); root.add(this.root); this.table = game; this.number = 0; this.last = 0; this.picks = []; this.cards = []; this.sounds = []; this.fire = sprites(200, glowStar(), { glow: 0.3, order: 26 }); this.halo = sprites(60, softDot(), { glow: 0.45, order: 19 }); this.root.add(this.fire.mesh, this.halo.mesh);
    this.map = new THREE.TextureLoader().load('assets/textures/yatra_cards.webp', () => { this.ready = true; }, undefined, () => { this.ready = true; console.error('[yatra] no pictures for the cards'); }); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 8; this.build(); this.bookIs();
    this.asked = sheet(1600, 256, 2.10, 0.336, 24); this.asked.mesh.material.depthTest = false; this.asked.mesh.visible = false; this.asked.says = ''; this.root.add(this.asked.mesh);
  }
  /** One round picture of the sheet. */
  round(r, order) { const m = still(new THREE.Mesh(new THREE.CircleGeometry(r, 44), new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false, transparent: true }))); m.renderOrder = order; m.userData.uv = m.geometry.getAttribute('uv').clone(); m.userData.of = ''; return m; }
  shows(m, who, funny = false) { const pic = `${who}${funny ? '!' : ''}`; if (m.userData.of === pic) return; m.userData.of = pic; const uv = m.geometry.getAttribute('uv'), was = m.userData.uv, c = NAMES.indexOf(who); for (let k = 0; k < uv.count; k += 1) uv.setXY(k, (c + mix(0.004, 0.996, was.getX(k))) / NAMES.length, ((funny ? 0 : 1) + was.getY(k)) / 2); uv.needsUpdate = true; }
  build() {
    const y1 = -R - 0.085, back = made([...as('plain', { geometry: new THREE.CylinderGeometry(R + 0.022, R + 0.022, 0.02, 32), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff4dc' }), ...as('painted', { geometry: softBox(0.624, 0.226, 0.03, 0.013, 1), matrix: place(0, y1, -0.006), color: '#b8452f' }), ...as('painted', { geometry: softBox(0.602, 0.204, 0.026, 0.010, 1), matrix: place(0, y1, 0.004), color: '#fff8e8' })]), rim = new THREE.CylinderGeometry(R + 0.046, R + 0.046, 0.008, 32).rotateX(Math.PI / 2), kit = back.material, skin = () => { const own = kit.clone(); own.onBeforeCompile = kit.onBeforeCompile; own.customProgramCacheKey = kit.customProgramCacheKey; own.forceSinglePass = true; own.transparent = true; return own; }; // each its own, for each fades by itself
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, skin()) : back; if (!i) back.material = skin(); Object.assign(board.userData, back.userData); board.userData.castShadow = false; board.renderOrder = 21;
      const face = this.round(R, 22), text = sheet(704, 304, 0.594, 0.2565, 23), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))); glow.renderOrder = 20; text.mesh.position.set(0, y1, 0.021); glow.position.z = -0.028; group.add(board, face, text.mesh, glow); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, face, text, glow, warm: 0, over: new Set(), says: '' }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 0.63, height: 0.64, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** The travel book: leather, two cream pages that lie a little open, six pale rings where stamps will be. */
  bookIs() {
    const g = this.book = new THREE.Group(), cream = '#fff3d6'; const b = made([...as('painted', { geometry: softBox(1.26, 0.60, 0.022, 0.010, 1), matrix: place(0, 0, -0.030), color: '#8a3b22' }), ...as('plain', { geometry: softBox(0.595, 0.545, 0.022, 0.008, 1), matrix: place(-0.302, 0, -0.008, { ry: 0.05 }), color: cream }, { geometry: softBox(0.595, 0.545, 0.022, 0.008, 1), matrix: place(0.302, 0, -0.008, { ry: -0.05 }), color: cream }), ...as('painted', { geometry: softBox(0.030, 0.56, 0.02, 0.008, 1), matrix: place(0, 0, -0.012), color: '#c98a4a' })]); b.userData.castShadow = false; b.renderOrder = 21; b.material.transparent = true; this.leather = b.material; g.add(b); this.stamps = [];
    const ring = new THREE.RingGeometry(0.098, 0.112, 40), empty = new THREE.RingGeometry(0.094, 0.104, 40); this.rings = []; for (const [who, x, y, turn] of [...Object.values(STAMPS), ...LAST]) { const hole = still(new THREE.Mesh(empty, new THREE.MeshBasicMaterial({ color: '#d9c199', fog: false, toneMapped: false, transparent: true }))), s = new THREE.Group(), face = this.round(0.098, 23), edge = still(new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#b3351c', fog: false, toneMapped: false, transparent: true }))); this.shows(face, who); hole.position.set(x, y, 0.012); hole.renderOrder = 22; edge.renderOrder = 24; s.add(face, edge); s.position.set(x, y, 0.016); s.rotation.z = turn; g.add(hole, s); this.stamps.push({ s, mats: [face.material, edge.material], x, y }); this.rings.push(hole.material); } g.visible = false; this.root.add(g);
  }

  /** Step `i` at second `t`. `yours`: when the question comes; `alone`: when the answer comes by itself. */
  see(i, step, t, lang, yours, alone) {
    letters(lang); if (i !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = 0; this.cards.forEach((c) => c.over.clear()); this.hush(); }
    const g = step.game ?? null; Object.assign(this, { number: i, lang, last: t, long: step.length, playing: !!g, rounds: g?.rounds ?? null }); this.turns = []; if (!g) { this.step = { ...step, game: null }; return; }
    // Each round begins when the one before is answered and its light has gone.
    const all = g.rounds ?? [g]; let from = yours; for (const [n, q] of all.entries()) { const own = this.picks.filter((p) => p.n === n), end = from + (alone - yours); let won = own.find((p) => p.right); if (!won && t >= end) { won = { n, i: q.right, at: end, right: true, alone: true }; this.picks.push(won); } this.turns.push({ n, q, from, end, won, own }); if (!won || t < won.at + 1.7) break; from = won.at + 1.7; }
    this.turn = this.turns.at(-1); Object.assign(this, { yours: this.turn.from, alone: this.turn.end, done: all.length }); this.step = { ...step, game: { ...this.turn.q } };
  }
  /** The second of the right answer of all of it; Infinity while there is none. */
  get whole() { const w = this.playing && this.turns.length === this.done ? this.turn.won : null; return w ? w.at : Infinity; }
  /** The second of the right answer of the round that is asked now. */
  get right() { return this.won?.at ?? Infinity; }
  get won() { return this.playing ? this.turn.won ?? null : null; }
  open(i) { const t = this.last; if (!this.playing) return false; const { from, end, won, own } = this.turn; return !won && !(this.rounds && i === 0) && t > from + (this.turn.n ? 0.75 : OPEN) && t < end && !own.some((p) => p.i === i) && t - Math.max(-9, ...own.map((p) => p.at)) > 0.5; }
  choose(i) { if (this.open(i)) this.picks.push({ n: this.turn.n, i, at: this.last, right: i === this.turn.q.right }); }
  /** How much of the air belongs to the game just now: then the written word goes. */
  get here() { return this.playing ? during(this.last, this.turns[0].from - 0.35, this.whole + (this.rounds ? 1e6 : LEFT + 0.5), 0.4) : 0; }
  get row() {
    if (this.worn) return { ...WORN, x: WORN.x - (this.rounds ? 0.42 : 0) - (this.aside ?? 0), size: this.rounds ? 0.84 : WORN.size, y: WORN.y + (this.up ?? 0) }; const cam = this.el.sceneEl.camera, wide = cam?.isPerspectiveCamera ? cam.aspect * Math.tan((cam.fov * Math.PI) / 360) : 1.49; // on a narrow picture nothing is cut on the left
    const size = this.rounds && wide < 1.4 ? 0.84 : this.rounds ? 0.99 : ROW.size; return { ...ROW, size, x: Math.max(ROW.x + (this.rounds ? -0.28 : 0), -(wide - (this.rounds ? 0.085 : 0.075)) * 1.82 + (ROW.gap + 0.312) * size) };
  }
  at(i) { const r = this.row; return [r.x + (i - 1) * r.gap * r.size, r.y, r.z]; }

  show(t, dt) {
    this.fire.begin(); this.halo.begin(); const T = this.playing ? this.turn : null, W = T?.won?.at ?? Infinity, own = T && t > T.from; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.line(own ? t : 0); this.pages(t);
    if (T && t > W) { const [x, y, z] = this.at(T.q.right), big = !T.won.alone; A.set(x, y, z + 0.08); this.burst(t - W - 0.05, A, big ? 46 : 30, 0.42); if (this.rang !== T.n + 1) { this.rang = T.n + 1; if (t - W < 0.5) this.chime(A, big); } }
    this.fire.end(); this.halo.end();
  }
  /** The book comes when all is answered; the new stamp falls into its ring. */
  pages(t) {
    const { book, row } = this, W = this.whole, s = t - W, k = this.playing ? smooth((s - 0.25) / 0.45) * (this.rounds ? 1 : 1 - smooth((s - LEFT) / 0.45)) : 0; book.visible = k > 0.01; if (!book.visible) return; const jolt = Math.exp(-Math.max(0, s - THUMP) * 9) * (s > THUMP ? 1 : 0);
    book.position.set(row.x, row.y - 0.10 - 0.10 * (1 - k) - 0.012 * jolt, row.z - 0.03); book.rotation.set(-0.10, 0.10, 0.012 * jolt); book.scale.setScalar(row.size * 1.12 * (0.86 + 0.14 * k)); this.leather.opacity = k; for (const m of this.rings) m.opacity = k;
    const keys = [...Object.keys(STAMPS).map(Number), 11, 11]; this.stamps.forEach(({ s: g, mats, x, y }, n) => { const step = keys[n], now = step === this.number, u = now ? clamp01((s - FLY) / FLIGHT) : step < this.number ? 1 : 0, fall = u ** 2; g.visible = u > 0; const [cx, cy] = now && !this.rounds ? [(this.at(this.turn.q.right)[0] - row.x) / (row.size * 1.12), 0.12] : [x, y + 0.1]; g.position.set(mix(cx, x, smooth(u * 1.15)), mix(cy, y, smooth(u * 1.15)), 0.016 + 0.20 * (1 - fall)); g.scale.setScalar(mix(2.0, 1, fall) * (now ? 1 + 0.10 * jolt : 1)); for (const m of mats) m.opacity = Math.min(k, now ? u * 5 : 1); if (now && s > THUMP) { A.set(g.position.x, g.position.y, 0.06).applyMatrix4(book.matrixWorld); this.burst(s - THUMP, A, 20, 0.26); } });
  }

  card(card, t, dt) {
    const { i, group, glow, face, text } = card, T = this.playing ? this.turn : null, q = T?.q, asks = !!this.rounds && i === 0, E = T?.from ?? 0, W = T?.won?.at ?? Infinity, mine = i === q?.right, who = q ? (this.rounds ? [q.who, 'desert', 'snow'][i] : q.cards[i]) : null, miss = T?.own.find((p) => p.i === i && !p.right)?.at ?? Infinity, late = T?.n ? 0.05 : RISE, stays = this.rounds && i > 0, first = !T?.n, end = this.rounds && T?.n === this.done - 1;
    const up = t ? (stays && !first ? 1 : pop(t, E + late + i * 0.13, 0.5)) : 0, gone = stays ? (end ? after(t, W + 0.35, 0.35) : 0) : asks ? after(t, W + 0.75, 0.4) : mine ? after(t, W + 0.45, 0.35) : Math.max(after(t, miss + 1.25, 0.4), after(t, W, 0.3)), big = mine || (asks && t > W) ? during(t, W, W + 1.2, 0.2) : 0, size = (0.5 + 0.5 * up) * (1 - 0.45 * gone), seen = clamp01(up * 1.6) * (1 - gone), row = this.row;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = seen > 0.01; const [bx, cy, cz] = this.at(i), no = t - miss, y = cy - 0.10 * (1 - clamp01(up)) + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3) + (asks ? 0.02 * Math.abs(Math.sin(this.last * 2.4)) : 0), cx = asks ? bx - 0.02 + (q ? smooth((t - W - 0.05) / 0.7) * 0.35 * (this.at(q.right)[0] - bx) : 0) : bx;
    // One that does not fit shakes its head with a funny face, and goes.
    group.position.set(cx, y, cz + 0.03 * big + (asks ? 0.04 : 0)); group.rotation.set(0, no > 0 ? 0.55 * Math.sin(no * 11) * Math.exp(-no * 2.0) : 0, no > 0 ? 0.10 * Math.sin(no * 5.5) * Math.exp(-no * 1.5) : 0); group.scale.setScalar(Math.max(0.001, row.size * size * (1 + 0.05 * card.warm + 0.07 * big))); if (card.hit.object3D) { card.hit.object3D.position.set(bx, y - 0.075, cz); card.hit.object3D.scale.setScalar(row.size); }
    if (!group.visible || !q) return; group.children[0].material.opacity = face.material.opacity = seen; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * seen; if (shine > 0.02) this.halo.add(cx, y, cz - 0.05, 1.1, 1.1, '#ffb02e', 0.5 * shine * seen); this.shows(face, who, no > 0 && !this.rounds);
    text.mesh.material.opacity = seen; const words = this.table.names[this.lang] ?? this.table.names.en, word = words[who], says = `${this.lang}|${word}`, ink = letters(this.lang); if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, set = fit(c, word, this.lang, canvas.width - 44, canvas.height, 238, 1); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** The question, on a pale band over the cards. */
  line(t) {
    const { asked: q, row } = this, T = this.playing ? this.turns[0] : null, k = t && T ? after(t, T.from, 0.4) * (1 - after(t, this.whole + 0.2, 0.35)) : 0; q.mesh.visible = k > 0.01; if (!q.mesh.visible) return; q.mesh.position.set(row.x, row.y + row.ask * row.size + 0.02 * (1 - k), row.z); q.mesh.scale.setScalar(row.size * (0.92 + 0.08 * k)); q.mesh.material.opacity = k;
    const own = this.table.ask[this.number] ?? {}, text = own[this.lang] ?? own.en ?? '', says = `${this.lang}|${text}`, ink = letters(this.lang); if (q.says === says || (ink && !ink.ready)) return; const { c, canvas, map } = q, set = fit(c, text, this.lang, canvas.width - 130, canvas.height - 24, 150, 1); c.clearRect(0, 0, canvas.width, canvas.height); if (set) { const w = Math.min(canvas.width - 16, set.wide + 110), h = 208, x = (canvas.width - w) / 2, y = (canvas.height - h) / 2; c.fillStyle = '#b8452f'; c.beginPath(); c.roundRect(x, y, w, h, 100); c.fill(); c.fillStyle = '#fff8e8'; c.beginPath(); c.roundRect(x + 9, y + 9, w - 18, h - 18, 92); c.fill(); write(c, set, canvas.width / 2, canvas.height / 2, '#9c2f16'); } map.needsUpdate = true; q.says = says;
  }
  burst(t, at, many, size) {
    if (t <= 0 || t > 2.1) return;
    for (let i = 0; i < many; i += 1) {
      const life = 1.25 + 0.75 * some(i, 1), k = t / life;
      if (k >= 1) continue;
      const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963, q = Math.sqrt(1 - v * v), far = (0.45 + 0.75 * some(i, 2)) * size * (1 - (1 - k) ** 3), s = (0.1 + 0.1 * some(i, 3)) * size * Math.min(1, k * 9) * (1 - 0.45 * k);
      this.fire.add(at.x + Math.cos(a) * q * far * 1.25, at.y + v * far + 0.3 * k * k, at.z + Math.sin(a) * q * far * 0.4, s, s, FIRE[i % FIRE.length], (1 - k) ** 1.1 * (0.75 + 0.25 * Math.sin(t * 17 + i * 2)), t * (some(i, 4) - 0.5) * 3);
    }
    if (t < 0.6) this.halo.add(at.x, at.y, at.z, 2.0 * size * after(t, 0, 0.3), 2.0 * size * after(t, 0, 0.3), '#ffc65a', 0.75 * (1 - smooth(t / 0.6)));
  }


  /* ---- sound: made here, from where the card hangs ---- */
  volume() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  /** Five soft bells going up. */
  chime(at, big) {
    try {
      const sound = THREE.AudioContext.getContext();
      if (sound.state !== 'running') return;
      const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener;
      out.gain.value = 0.16 * this.volume() * (big ? 1 : 0.7);
      pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z;
      out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, big ? 5 : 4).forEach((note, i) => [[1, 1], [2.76, 0.22]].forEach(([over, loud]) => {
        const bell = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.02 + i * 0.1;
        bell.frequency.value = note * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, from + 1.1);
        bell.connect(g); g.connect(out); bell.start(from); bell.stop(from + 1.15); this.sounds.push(bell);
      }));
      this.pan = pan;
    } catch { /* A device that cannot make the sound still has the light. */ }
  }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; this.pan?.disconnect(); this.pan = null; }
  remove() { this.hush(); for (const card of this.cards) card.hit.remove(); for (const many of [this.fire, this.halo]) { many.mesh.removeFromParent(); many.dispose(); } this.map.dispose(); this.asked.map.dispose(); }
}
