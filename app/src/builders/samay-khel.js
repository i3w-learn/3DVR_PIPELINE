/**
 * The game of "What time is it? O'clock" (samay.js): "Where is three o'clock?" Three small clocks come up in one row before the
 * tower. They are true clocks: the same numbers, the same red and blue hands, set by the same sums as the great dial, so a child
 * can compare them with it. The right one lights a window of the tower; one that is not it shakes its head, and the red hand of
 * the great dial shines. Nobody has to play: the right clock lights by itself before the step ends.
 *
 * At seven the cards show what one does (waking, sleeping, playing), and at nine each clock carries a small picture of its hour. The
 * pictures are taken of this very lesson (tools/build/samay-cards.js).
 *
 * What is remembered, how a card is chosen, the bubble, sparkles and bells are those of the magic words (jadukhel.js). Every
 * sentence comes from tools/build/clocktime.js. Registers nothing.
 */
import { fit, Khel, letters, plate, write } from './jadukhel.js';
import { little, plainOf, sheetOf } from './samay-dial.js';
import { loadDigits } from './samay-ank.js';
import { V, after, clamp01, during, mix, picture, pop, quiet } from './samay-stuff.js';

/** All of this stands this much nearer than where it is measured (1.9 m before the eyes), and is as much smaller: so nothing of the square ever stands before a card. */
const NEAR = 0.747, EYE = 1.25, nearer = (P) => { const at = (a) => [a[0] * NEAR, EYE + (a[1] - EYE) * NEAR, a[2] * NEAR]; return { y: EYE + (P.y - EYE) * NEAR, z: -1.9 * NEAR, gap: P.gap.map((v) => v * NEAR), size: P.size.map((v) => v * NEAR), x: P.x.map((v) => v * NEAR), ask: P.ask.map(at) }; };
/** Three cards in one straight row, flat to the eyes: the middle one (`x`), how far apart, how large; where the question stands (`ask`): [x, y of its lower edge, size], beside the dial, never on it. Each for three places: the square; her home, where the myna asks from the right; the bench at lunch, where the two sit at the right. The same in a headset. */
const FLAT = nearer({ x: [-0.26, 0.46, -0.60], y: 0.665, gap: [0.75, 0.75, 0.66], size: [0.93, 0.93, 0.82], ask: [[1.52, 1.62, 1.0], [1.72, 1.45, 0.85], [1.62, 1.66, 0.95]] }), LENS = nearer({ x: [-0.40, 0.24, -0.54], y: 0.60, gap: [0.60, 0.60, 0.60], size: [0.75, 0.75, 0.75], ask: [[1.26, 1.48, 0.70], [1.42, 1.29, 0.65], [1.28, 1.48, 0.70]] });
/** The widest a question may be, in metres at size 1. */
const NARROW = 1.19;
/** Where a picture card has its picture and its word, and where a clock has its small picture. */
const PIC = { wide: 0.67, tall: 0.5025, y: 0.090 }, WORDS = { wide: 0.67, tall: 0.145, y: -0.258 }, BADGE = { r: 0.135, at: 0.292 }, CELLS = ['wake', 'sleep', 'play', 'moon', 'school', 'lunch'];
const RISE = 0.7, SIDE = 0.74, FLY = 0.3, FLIGHT = 0.9, A = V(), B = V();
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return new THREE.ShapeGeometry(s, 6); };
/** Cell `n` of the sheet of pictures: three wide ones above, three round ones below. */
const cellOf = (g, n) => { const uv = g.getAttribute('uv'), top = n < 3; for (let i = 0; i < uv.count; i += 1) uv.setXY(i, ((n % 3) + uv.getX(i)) / 3, top ? 1 - (384 / 896) * (1 - uv.getY(i)) : (512 / 896) * uv.getY(i)); return g; };

export class SamayKhel extends Khel {
  constructor({ el, root }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 19; this.ready = false; loadDigits().then((all) => { if (!this.gone) { this.make(all); this.ready = true; } }); }
  build() {}
  make(all) {
    const rim = round(SIDE + 0.115, SIDE + 0.115, 0.115), board = sheetOf([[round(SIDE + 0.03, SIDE + 0.03, 0.09), '#8a5a34'], [round(SIDE, SIDE, 0.078), '#fff4dc', 0.004]]), photo = picture('samay_cards.webp', { repeat: false }), views = CELLS.map((_, n) => cellOf(n < 3 ? new THREE.PlaneGeometry(PIC.wide, PIC.tall) : new THREE.CircleGeometry(BADGE.r, 32), n)), pale = (more = {}) => plainOf({ vertexColors: false, ...more });
    const canvas = document.createElement('canvas'); canvas.width = 2304; canvas.height = 166; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.names = { canvas, map, c: canvas.getContext('2d'), says: '' };
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), put = (g, m, z, order, on = group) => { const o = quiet(new THREE.Mesh(g, m)); o.position.z = z; o.renderOrder = order; on.add(o); return o; }, glow = put(rim, pale({ color: '#ffb92a' }), -0.012, 6), plate = put(board, plainOf(), -0.006, 7), clock = little(all), pic = new THREE.Group(), strip = new THREE.PlaneGeometry(WORDS.wide, WORDS.tall), uv = strip.getAttribute('uv'); for (let q = 0; q < uv.count; q += 1) uv.setX(q, (i + uv.getX(q)) / 3); const scene = put(views[0], pale({ map: photo }), 0.004, 9, pic), word = put(strip, pale({ map }), 0.005, 10, pic), badge = put(views[3], pale({ map: photo }), 0.012, 14); scene.position.y = PIC.y; word.position.y = WORDS.y; badge.position.set(BADGE.at, -BADGE.at, 0.012); clock.group.scale.setScalar(SIDE / 2 / 1.21); clock.group.position.z = 0.004; group.add(clock.group, pic); group.visible = false; this.root.add(group); const fades = [plate, scene, word, badge]; clock.group.traverse((o) => { if (o.isMesh) fades.push(o); }); const card = { i, group, glow, clock, pic, scene, badge, fades, hands: [], warm: 0, over: new Set(), of: null }; card.hit = this.target(card); this.cards.push(card); }
    this.views = views;
  }
  /** The three words under the pictures, in the language of the class. */
  write(list) { const n = this.names, says = `${this.lang} ${list}`; if (n.says === says) return; n.says = says; const { c, canvas, map } = n, W = canvas.width / 3, H = canvas.height; c.clearRect(0, 0, canvas.width, H); list.forEach((text, i) => { const set = fit(c, text, this.lang, W - 30, H - 10, 148, 1); if (set) write(c, set, (i + 0.5) * W, H / 2, '#33203f'); }); map.needsUpdate = true; }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: SIDE + 0.04, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  get where() { return this.el.sceneEl.renderer?.xr?.isPresenting ? LENS : FLAT; }
  /** `yours`: the second from which it is the child's turn. */
  see(number, step, t, yours, lang) { letters(lang); const q = step.ask, say = q && (q.say[lang] ?? q.say.en); super.see(number, { ...step, length: step.length * 1000, game: q && { cards: q.cards, right: q.right, badges: q.badges, names: q.names?.[lang] ?? q.names?.en, en: { ask: say[0], yes: say[1], wrong: say[2] } } }, t, { yours }, 'en'); this.lang = lang; }
  /** What it does to the square: `ask` 0 to 1 while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.1, W + 3, 0.3, 0.6) : 0, no: X < Infinity ? during(t, X + 0.1, X + 2.2, 0.25, 0.5) : 0, to: on >= 0 ? this.at(on) : null }; }
  /** How far the light of this step has come to its window: 0 to 1. */
  come(t) { return this.playing ? clamp01((t - this.right - FLY) / FLIGHT) : 0; }
  /** `where`: 0 the square, 1 her home, 2 the bench. `from`: the head of the one who asks, in the room; `window`: where the window is that lights up, in the room. */
  show(t, dt, from, window, place) {
    this.place = place; const P = this.where, at = P.ask[place]; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); const depth = P.z / (from.z || -2), x = from.x * depth; this.talk(t, { x }, { x }, { x: at[0], y: at[1], z: P.z, size: at[2] });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 46 : 34, 0.42); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const k = (t - W - FLY) / FLIGHT; if (k > 0 && k < 1.3) for (let i = 11; i >= 0; i -= 1) { const q = k - i * 0.03; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q), m = 1 - e, fade = (1 - i / 12) ** 1.4, s = (i ? 0.13 * fade : 0.24) * mix(1, 1.8, e); B.set(m * m * A.x + 2 * m * e * (A.x * 0.4 + window.x * 0.6 + 0.25) + e * e * window.x, m * m * A.y + 2 * m * e * (window.y + 0.2) + e * e * window.y, m * m * A.z + 2 * m * e * mix(A.z, window.z, 0.4) + e * e * (window.z + 0.15)); this.halo.add(B.x, B.y, B.z, s * 1.5, s * 1.5, '#ffb43a', i ? 0.6 * fade : 0.95); this.fire.add(B.x, B.y, B.z + 0.02, s, s, i ? '#ffd76a' : '#fff3c4', i ? 0.7 * fade : 1, q * 4 + i); } this.burst(t - W - FLY - FLIGHT, window, 22, 0.55); }
    this.fire.end(); this.halo.end();
  }
  at(i) { const P = this.where; return [P.x[this.place ?? 0] + (i - 1) * P.gap[this.place ?? 0], P.y, P.z]; }
  card(card, t, dt) {
    const { i, group, glow, clock, fades } = card, P = this.where, size = P.size[this.place ?? 0], E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.7, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const x = cx, y = cy - 0.12 * (1 - Math.min(1, up)) - 0.04 * sink + 0.02 * big + 0.005 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.06 * sink + 0.04 * big;
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.04 * card.warm + 0.06 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y, z); card.hit.object3D.scale.setScalar(size); } if (!group.visible || !game) return; for (const o of fades) o.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave); const key = `${game.cards[i]} ${game.badges?.[i] ?? ''}`; if (card.of !== key) { card.of = key; const hour = typeof game.cards[i] === 'number'; clock.group.visible = hour; card.pic.visible = !hour; if (hour) clock.set(game.cards[i]); else card.scene.geometry = this.views[CELLS.indexOf(game.cards[i])]; card.badge.visible = Boolean(game.badges); if (game.badges) card.badge.geometry = this.views[CELLS.indexOf(game.badges[i])]; } if (game.names) this.write(game.names);
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 2.4, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.35, to: Infinity }; }
  /** As in the magic words, but narrow: two short rows, so that it fits beside the dial. */
  drawBubble(text, tail) {
    const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, per = W / 1.6, foot = 0.12 * per, pad = 44; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, NARROW * per - 2 * pad, H - foot - pad * 1.5 - 24, text.length < 17 ? 196 : 150, 3); if (!set) return;
    const w = Math.max(520, set.wide + pad * 2), h = set.step * set.lines.length + pad * 1.5, x = (W - w) / 2, y = H - foot - h, tx = W / 2 + Math.max(-w / 2 + 120, Math.min(w / 2 - 120, (tail ?? 0) * per)), tip = tx + Math.sign(tail || 0.01) * 30, root = y + h - 12, wedge = () => { c.beginPath(); c.moveTo(tx - 56, root); c.lineTo(tip, H - 8); c.lineTo(tx + 56, root); c.closePath(); };
    c.lineWidth = 14; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round'; wedge(); c.stroke(); plate(c, x, y, w, h, 64); c.stroke(); c.fill(); wedge(); c.fill(); write(c, set, W / 2, y + h / 2, '#33203f'); map.needsUpdate = true; /* where the paper lies on its sheet, for the checks */ this.bubble.mesh.userData.paper = [x / W, y / H, (x + w) / W, (y + h) / H];
  }
  remove() { this.gone = true; super.remove(); for (const g of this.views ?? []) g.dispose(); this.names?.map.dispose(); }
}
