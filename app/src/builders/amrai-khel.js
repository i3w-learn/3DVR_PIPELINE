/**
 * The game of "Bandar Mama": "Dress Bandar Mama".
 *
 * After five of the lines somebody asks one small thing and three round cards rise in one row, a picture and a word on
 * each, so a child who cannot read can play. The right one sends a spark up to the cord over the clearing, and one more
 * paper lantern burns: five questions, five lanterns. A card that does not fit shakes its head and goes away; that is all.
 * Nobody has to play: the right card lights by itself. In the fifth step each touch on Bandar Mama is one more pose, in
 * the eighth a touched friend hops and a touched lamp swings, in the ninth the tail waves back.
 *
 * What is remembered, how a card is chosen, the bubble, the sparkles and the bells are the game of the magic words
 * (jadukhel.js). The pictures are on one sheet (textures/amrai_cards.jpg, taken by tools/build/amrai-cards.js). Every
 * sentence comes from GAME in tools/build/kavitabandar.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { FIVE } from './amrai-diye.js';
import { after, clamp01, during, mix, smooth } from './amrai-jagah.js';
import { BYE } from './amrai-naach.js';

const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** The three cards: one straight row before the table, under every face. On a flat screen the same row stands nearer and is smaller (NEAR) and nothing is drawn over it, for there the clearing comes close; in a headset it is a little smaller (LENS), so that it covers nobody behind it. */
const CARD = { x: 0.76, far: 0.500, y: 0.950, z: -1.40, r: 0.2175 }, BOARD = { w: 0.462, h: 0.176, y: 0.066 }, NEAR = 0.72, HIGHER = 0.0, LENS = 0.80, EYE = [0, 1.26, 0.22], RISE = 0.7, COLS = 5, ROWS = 3, INK = '#4a1d10';
/** From the card to the lantern: when the spark leaves, and how long it flies. */
const FLY = 0.4, FLIGHT = 1.1, A = new THREE.Vector3(), B = new THREE.Vector3();

export class AmraiKhel extends Khel {
  constructor({ el, root, plan }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.asks = plan.steps.map((s, i) => (s.game?.right !== undefined ? i + 1 : 0)).filter(Boolean);
    const map = this.map = new THREE.TextureLoader().load('assets/textures/amrai_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.fire.mesh.renderOrder = 12; this.halo.mesh.renderOrder = 7.5; this.bubble.mesh.renderOrder = 8; this.build();
  }

  build() {
    const r = CARD.r, own = (m) => { m.userData = { castShadow: false, receiveShadow: false }; return m; }, plain = (o) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, ...o });
    // The back: a cream round with a brown edge, and under it a small board for the word.
    const parts = [], paint = (g, color, z) => { const c = new THREE.Color(color), n = g.getAttribute('position').count; g.translate(0, 0, z); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => { const y = g.getAttribute('position').getY(Math.floor(i / 3)); return [c.r, c.g, c.b][i % 3] * mix(0.86, 1.06, clamp01(0.5 + y / (2.6 * r))); }), 3)); parts.push(g.index ? g.toNonIndexed() : g); }, board = (w, h, e) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + e, -y); s.lineTo(x - e, -y); s.quadraticCurveTo(x, -y, x, -y + e); s.lineTo(x, y - e); s.quadraticCurveTo(x, y, x - e, y); s.lineTo(-x + e, y); s.quadraticCurveTo(-x, y, -x, y - e); s.lineTo(-x, -y + e); s.quadraticCurveTo(-x, -y, -x + e, -y); return new THREE.ShapeGeometry(s, 5).translate(0, -r - BOARD.y, 0); };
    paint(new THREE.CircleGeometry(r + 0.022, 48), '#8a3b1e', 0); paint(new THREE.CircleGeometry(r + 0.014, 48), '#ffedc4', 0.0012); paint(board(BOARD.w, BOARD.h, 0.046), '#8a3b1e', 0.0024); paint(board(BOARD.w - 0.016, BOARD.h - 0.016, 0.040), '#fff4dc', 0.0036);
    const back = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const list = parts.map((g) => g.getAttribute(k).array), all = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of list) { all.set(a, at); at += a.length; } back.setAttribute(k, new THREE.BufferAttribute(all, 3)); } parts.forEach((g) => g.dispose());
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), base = own(new THREE.Mesh(back, plain({ vertexColors: true }))), face = own(new THREE.Mesh(new THREE.CircleGeometry(r, 44), plain({ map: this.map }))), text = sheet(768, 280, 0.434, 0.1582, 11), glow = own(new THREE.Mesh(new THREE.RingGeometry(r + 0.014, r + 0.042, 48), plain({ color: '#ffc02e' })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); base.renderOrder = 9; glow.renderOrder = 9.2; face.renderOrder = 10; face.position.z = 0.0024; glow.position.z = 0.0006; text.mesh.position.set(0, -r - BOARD.y, 0.006); group.add(base, glow, face, text.mesh); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, base, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.hitBox(card); this.cards.push(card);
    }
  }
  /** What the ray meets: a plain box nobody sees; not there while the card cannot be chosen. */
  hitBox(card) { const box = super.hitBox(card); box.setAttribute('geometry', { primitive: 'box', width: 0.47, height: 0.59, depth: 0.05 }); return box; }

  see(number, step, t, lang) { super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** Seconds since the right card was chosen in step `i`, below 0 before that. */
  won0(i, t) { return i === this.number - 1 && this.playing && this.won ? t - this.right : -1; }
  /** How far each of the five lanterns burns: those of the questions before; this one's when the spark has come. */
  lanternsLit(t) { return this.asks.map((n) => (n < this.number ? 1 : n > this.number || !this.won ? 0 : after(t, this.right + FLY + FLIGHT - 0.05, 0.5))); }
  /** In which seconds of a step the cards are there: then the clearing stands a little higher, so that nobody is behind them. */
  room(step, t, lang) { return step.game?.right === undefined ? 0 : during(t, (step.yours?.[lang] ?? 0) + 0.1, step.length - 0.4, 1.0); }

  /** `from`: the head of who asks, { x, y, z }; `at`: where the bubble is; `off`: how far the clearing stands from its own numbers. */
  show(t, dt, { from, at, off, dark = 0 }) {
    this.dark = dark; this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting); this.fire.begin(); this.halo.begin(); for (const f of [this.fire, this.halo]) f.mesh.material.depthTest = this.near; const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at); if (dark) { this.bubble.mesh.visible = true; this.bubble.mesh.scale.setScalar(0.01); this.fire.add(0, 1, -3, 0.01, 0.01, '#ffffff', 0.02, 0); this.halo.add(0, 1, -3, 0.01, 0.01, '#ffffff', 0.02); }
    if (this.playing && t > W) {
      const big = !this.won?.alone, [x, y, z] = this.at(this.step.game.right); A.set(x, y + 0.04, z + 0.08); this.burst(t - W - 0.05, A, big ? 56 : 40, this.near ? 0.42 : 0.42 * NEAR); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const lamp = FIVE[this.asks.indexOf(this.number)], p = lamp?.now ?? lamp?.at; if (p) { B.set(p[0] + off.x, p[1] + off.y, p[2] + off.z + 0.12); this.spark((t - W - FLY) / FLIGHT, A, B); this.burst(t - W - FLY - FLIGHT, B, 30, 0.75); }
    } this.fire.end(); this.halo.end();
  }
  /** A small fire with a tail: up over the table and into the paper. */
  spark(k, from, to) {
    if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.15), mix(from.y, to.y, 0.75), mix(from.z, to.z, 0.30)];
    for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.026; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, x = m * m * from.x + 2 * m * e * mid[0] + e * e * to.x, y = m * m * from.y + 2 * m * e * mid[1] + e * e * to.y, z = m * m * from.z + 2 * m * e * mid[2] + e * e * to.z, fade = (1 - i / 13) ** 1.4, s = (i ? 0.13 * fade : 0.24) * mix(0.8, 1.7, e); this.halo.add(x, y, z, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(x, y, z + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); }
  }
  /** Where card `i` stands. */
  at(i) { const p = [CARD.x + (i - 1) * CARD.far, CARD.y, CARD.z]; return this.near ? [CARD.x + (i - 1) * CARD.far * LENS, p[1] + HIGHER, p[2] + 0.03] : p.map((v, n) => mix(EYE[n], v, NEAR)); }

  card(card, t, dt) {
    const { i, group, glow, face, text, base } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13;
    // From half its size, softly; a wrong one shakes its head and fades away; the others go when the right one is found.
    const seen = t ? after(t, from, 0.3) : 0, up = t ? pop(t, from, 0.5) : 0, no = after(t, miss + 0.75, 0.4), leave = mine ? after(t, W + 1.3, 0.4) : after(t, W, 0.35), big = mine ? during(t, W, W + 1.7, 0.2) : 0, k = seen * (1 - leave) * (1 - no), shake = t > miss ? Math.sin((t - miss) * 19) * Math.exp(-(t - miss) * 2.6) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = k > 0.01 || Boolean(this.dark);
    const [cx, cy, cz] = this.at(i), S = this.near ? LENS : NEAR, x = cx + 0.030 * shake * S, y = cy + (-0.05 * no - 0.05 * leave + 0.022 * big) * S, z = cz + 0.03 * big - 0.02 * no, turn = this.near ? Math.atan2(-x, 0.22 - z) : 0; group.position.set(x, y, z); group.rotation.set(this.near ? -0.27 : 0, turn + 0.30 * shake, 0); group.scale.setScalar(this.dark && k < 0.01 ? 0.01 : S * mix(0.5, 1, clamp01(up)) * (up > 1 ? up : 1) * (1 - 0.25 * Math.max(no, leave)) * (1 + 0.07 * card.warm + 0.12 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, cy - 0.056 * S, cz); card.hit.object3D.scale.setScalar(S); card.hit.object3D.rotation.set(0, turn, 0); }
    if (!group.visible) return; for (const m of [base.material, face.material, text.mesh.material, glow.material]) m.depthTest = this.near; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * k; for (const m of [base.material, face.material, text.mesh.material]) m.opacity = this.dark ? 0.02 : k; if (shine > 0.02) this.halo.add(x, y, z - 0.03, 0.62 * S, 0.62 * S, '#ffb02e', 0.55 * shine * k);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let n = 0; n < uv.count; n += 1) uv.setXY(n, ((f % COLS) + 0.02 + 0.96 * was.getX(n)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + 0.02 + 0.96 * was.getY(n)) / ROWS); uv.needsUpdate = true; }
    const word = this.game?.names?.[f]; if (!word) return; const says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 66, canvas.height - 14, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 214)?.step ?? 214) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, { game, step } = this; if (!game?.ask) return null;
    if (!this.playing) { if (step.act === 'show') return { text: game.ask, from: E + 0.3, to: this.long - 0.3 }; if (step.act === 'all') { const [m0, m1] = step.at.music[1]; return { text: game.ask, from: m0 + 0.2, to: m1 - 0.6 }; } const N = step.at?.bye?.[this.lang] ?? 2; return { text: game.ask, from: N + BYE.lands + 1.1, to: this.long + 9 }; }
    if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 2.6 ? { text: game.wrong, from: X + 0.1, to: X + 2.6 } : { text: game.ask, from: t >= X ? X + 2.6 : E + 0.15, to: Infinity };
  }
  remove() { super.remove(); this.map.dispose(); }
}
void smooth;
