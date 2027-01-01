/**
 * The game of "Rhyming words" (tukbandi.js): "What rhymes with CAT?"
 *
 * After each of the first five pairs three round cards come up in one straight row in the free sky: a picture of a thing of this lesson with its word, so that
 * a child who cannot read can play by ear. Each card has its own soft tone: the right one has the tone the two words rang with, another one another, so that
 * one hears it too. A card that does not fit shakes its head, kindly. Nobody has to play: the right card answers by itself; then both words come again and ring.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles), with the cards of "Air around us"
 * (purvai-khel.js, copied). The pictures are on one sheet (textures/tukbandi_cards.webp, made by tools/build/tukbandi-cards.js). Every sentence comes from ASK
 * in tools/build/rhymingwords.js. Registers nothing.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { after, clamp01, during, mix, picture, smooth } from './tukbandi-stuff.js';

const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; }, INK = '#24405c', COLS = 4, ROWS = 4, RISE = 0.7, FLY = 0.55, r = 0.165, A = new THREE.Vector3();
const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : 1 + 2.0 * (k - 1) ** 3 + 1.0 * (k - 1) ** 2; };
/** The tones of the cards: the right one is the tone of the rhyme (tukbandi.js). */
export const TONE = 659.3; const OTHER = [415.3, 523.3, 370.0];
/** Where the middle card stands from the child's eyes, how far apart they are, and how large. */
const ROW = { flat: { x: 0, y: 0.645, z: -1.15, apart: 0.478, size: 1.10, bubble: -0.505, wide: 0.86, lines: 1, letters: 112 }, lens: { x: 0, y: 1.10, z: -1.30, apart: 0.541, size: 1.25, bubble: -0.652, wide: 0.86, lines: 2, letters: 162 } };

export class TukbandiKhel extends Khel {
  constructor({ el, root, eye }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.eye = eye; this.paper.visible = false; this.map = picture('tukbandi_cards.webp'); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 30; this.bubble.mesh.material.color.setScalar(0.86); }
  get done() { return Boolean(this.map.userData.ready); }
  build() {
    const back = made([...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.015, r + 0.015, 0.006, 32), matrix: place(0, 0, -0.005, { rx: Math.PI / 2 }), color: '#fff8e8' }), ...as('painted', { geometry: softBox(0.424, 0.156, 0.008, 0.003, 1), matrix: place(0, -r - 0.05, 0.002), color: '#c2502e' }), ...as('painted', { geometry: softBox(0.405, 0.137, 0.008, 0.003, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fff8e8' })]), rim = new THREE.CylinderGeometry(r + 0.036, r + 0.036, 0.008, 32).rotateX(Math.PI / 2);
    /* they are read at every hour: their own light, not the day's */ back.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, color: '#f0f0f0' });
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(back.geometry, back.material) : back; Object.assign(board.userData, back.userData); still(board);
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 32), this.faceOn)), text = sheet(768, 256, 0.36, 0.12, 24), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#b4bcc8', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.010); glow.position.z = -0.014; pale.position.z = 0.003; board.renderOrder = 21; face.renderOrder = 22; glow.renderOrder = 20; pale.renderOrder = 23; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group);
      const card = { i, group, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 0.4, height: 0.5, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Each language has its own time to choose: a good four seconds, then the right card answers by itself. */
  see(number, step, t, lang) { letters(lang); const yours = step.yours?.[lang] ?? step.yours?.en ?? 0; super.see(number, { ...step, length: 1000 * (step.game ? Math.min(step.length, yours + 1.35 + 4.4 + 4.5) : step.length) }, t, { yours }, lang); }
  /** While a card is to be found the two words are away: 0 to 1. */
  away(t) { return this.playing ? after(t, this.yours - 0.35, 0.35) * (this.right < 1e6 ? 1 - after(t, this.right + 1.2, 0.3) : 1) : 0; }
  /** What the two look at while a card is to be chosen, and how much. */
  get sight() { if (!this.playing) return null; const t = this.last, k = during(t, this.yours + RISE, Math.min(this.right + 0.9, 1e6), 0.4), over = this.right < Infinity ? this.step.game.right : this.cards.findIndex((c) => c.warm > 0.4); return k > 0 ? { to: this.at(over >= 0 ? over : 1 + 0.8 * Math.sin(t * 0.8)), k } : null; }
  show(t, dt, { lens }) {
    const how_ = lens ? ROW.lens : ROW.flat; if (how_ !== this.how) this.bubble.says = ''; this.how = how_; const { how } = this, W = this.right, own = this.playing && t > this.yours; this.fire.begin(); this.halo.begin(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); const [bx, by, bz] = this.at(1); this.talk(t, null, null, { x: bx - (lens && this.side ? 0.06 : 0) /* clear of the goat */, y: by + how.bubble * how.size, z: bz - 0.02, size: how.wide, most: how.lines, px: how.letters - (lens && this.lang !== 'en' ? 12 : 0) });
    for (const q of this.picks) if (!q.heard) { q.heard = true; if (!q.right && t - q.at < 0.5) this.tone([OTHER[q.i]], 0.5); }
    if (this.playing && t > W) { const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right); A.set(cx, cy, cz + 0.04); this.burst(t - W - 0.05, A, big ? 44 : 32, 0.36 * how.size); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.tone([TONE, TONE], 0.34); } }
    this.fire.end(); this.halo.end();
  }
  /** Soft bells, one after the other. */
  tone(list, apart) { try { const c = THREE.AudioContext.getContext(); if (c.state !== 'running') return; list.forEach((f, i) => { const from = c.currentTime + 0.01 + i * apart, g = c.createGain(); g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(0.07 * this.volume(), from + 0.02); g.gain.exponentialRampToValueAtTime(0.0004, from + 1.1); g.connect(c.destination); for (const [k, loud] of [[1, 1], [2, 0.22]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f * k; q.gain.value = loud; o.connect(q); q.connect(g); o.start(from); o.stop(from + 1.15); this.sounds.push(o); } }); } catch { /* it is seen all the same */ } }
  at(i) { const { eye, how = ROW.flat } = this; return [eye[0] + how.x + (this.side ?? 0) + (i - 1) * how.apart, eye[1] + how.y, eye[2] + how.z]; }
  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t > from ? 0.5 + 0.5 * pop(t, from, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + FLY + 0.30, 0.35) : after(t, W + 0.75, 0.4), big = mine ? during(t, W, W + 1.2, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01; const [x, cy, cz] = this.at(i), y = cy - 0.03 * sink - 0.06 * leave * (mine ? 0 : 1) + 0.01 * big + 0.005 * Math.sin(this.last * 1.6 + i * 1.3), z = cz + (this.how === ROW.lens ? 0.04 * big - 0.1 * sink : 0); /* on a flat screen nearer and further would slide it to the side */
    // One that does not fit shakes its head, kindly.
    group.position.set(x, y, z); const tried = this.how ? during(t, W - 0.05, W + 0.75, 0.15, 0.3) : 0, off = 0; group.rotation.set(0, sink > 0 ? 0.42 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, tried * (mine ? 0.10 : 0.022) * Math.sin(t * 34 + i)); group.scale.setScalar(Math.max(0.001, this.how.size * size * (1 - 0.14 * sink) * (1 + 0.05 * card.warm + 0.05 * big))); 
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.06, z); card.hit.object3D.scale.setScalar(this.how.size); }
    if (!group.visible || !game) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.62 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.8 * this.how.size, 0.8 * this.how.size, '#ffb02e', 0.4 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + mix(0.004, 0.996, was.getX(k))) / COLS, (ROWS - 1 - Math.floor(f / COLS) + mix(0.004, 0.996, was.getY(k))) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); text.mesh.scale.setScalar(this.how === ROW.lens ? 1.15 : 1.10); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = null;
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, 'en', canvas.width - 40, canvas.height - 16, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 200)?.step ?? 200) / 1.16)), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.0, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8 } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
