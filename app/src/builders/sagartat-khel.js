/**
 * The game of "Counting back to zero" (sagartat.js): after five of the lines one small thing is asked, and three round cards come up in one straight row:
 * a number and its name each. The right one sends a golden spark to the stand of the rocket and paints a star there; one that does not fit only shakes
 * its head and steps back. Nobody has to play: the right card answers by itself. The cards never light a lamp of the row of numbers.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). Every sentence comes from ASK in
 * tools/build/countdown.js. Registers nothing.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { after, clamp01, during, mix, pop, smooth } from './sagartat-stuff.js';

const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; }, INK = '#24405c', COLS = 4, ROWS = 3, RISE = 0.7, FLY = 0.4, FLIGHT = 1.3, r = 0.165, A = new THREE.Vector3(), B = new THREE.Vector3();
/** The acts with a question: each paints the star of its place. */
export const ASKS = ['ten', 'seven', 'nothing', 'takeout', 'birds'];
/** The numbers 0 to 10 on one sheet, plain letters without any gradient. */
const sheetOf = () => { const c = document.createElement('canvas'), S = 256; c.width = S * COLS; c.height = S * ROWS; const g = c.getContext('2d'); g.fillStyle = '#fff6e0'; g.fillRect(0, 0, c.width, c.height); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#c5301c'; for (let n = 0; n < 11; n += 1) { g.font = `800 ${n > 9 ? 168 : 196}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; g.fillText(String(n), (n % COLS + 0.5) * S, (Math.floor(n / COLS) + 0.5) * S + (n > 9 ? 60 : 70)); } const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map; };
/** Where the middle card stands from the child's eyes, how far apart they are, and how large. In the frog's step the umbrella is above, so the row stands lower. */
const ROW = { flat: { x: -0.075, y: 0.315, z: -1.15, apart: 0.365, size: 0.92, bubble: 0.262, wide: 0.92, lines: 1, letters: 112 }, lens: { x: -0.14, y: 0.32, z: -1.78, apart: 0.46, size: 1.08, bubble: 0.30, wide: 0.98, lines: 1, letters: 128 } };

export class SagarKhel extends Khel {
  constructor({ el, root, eye }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.eye = eye; this.paper.visible = false; this.map = sheetOf(); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 30;
  }
  build() {
    const back = made([...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.015, r + 0.015, 0.006, 32), matrix: place(0, 0, -0.005, { rx: Math.PI / 2 }), color: '#fff8e8' }), ...as('painted', { geometry: softBox(0.366, 0.140, 0.008, 0.003, 1), matrix: place(0, -r - 0.05, 0.002), color: '#c2502e' }), ...as('painted', { geometry: softBox(0.348, 0.120, 0.008, 0.003, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fff8e8' })]), rim = new THREE.CylinderGeometry(r + 0.036, r + 0.036, 0.008, 32).rotateX(Math.PI / 2);
    /* they are read in the sun and in the rain: their own light, not the day's */ back.material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false });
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
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** How far the word of step `step` has gone at its second `t`, because the cards want its place. */
  static gone(step, t, lang) { return step.game ? after(t, (step.yours[lang] ?? step.yours.en) - 0.35, 0.35) : 0; }
  /** What the two look at while a card is to be chosen, in the room, and how much. */
  get sight() { if (!this.playing) return null; const t = this.last, k = during(t, this.yours + RISE, Math.min(this.right + 0.9, 1e6), 0.4), over = this.right < Infinity ? this.step.game.right : this.cards.findIndex((c) => c.warm > 0.4); return k > 0 ? { to: this.at(over >= 0 ? over : 1 + 0.8 * Math.sin(t * 0.8)), k } : null; }
  /** How long ago the right one was found, and how glad all are about it. */
  joy(t) { const s = t - this.right; return s > 0 ? smooth((s - 0.1) / 0.35) * (1 - smooth((s - 3.0) / 0.9)) : 0; }

  /** How much of star `n` is there at second `t` of step `i`. `steps`: the plan. */
  star(n, i, t, steps) { const own = steps.findIndex((s) => s.act === ASKS[n]), k = own < i ? 1 : own > i || !this.playing ? 0 : clamp01((t - this.right - FLY - FLIGHT + 0.06) / 0.5); return k <= 0 ? 0 : k >= 1 ? 1 : pop(k, 0, 1); }
  /** `goal(n)`: where star `n` is in the room; `warm`: what the finger that rests on a thing sees: [x, y, z, size, how much]. */
  show(t, dt, { lens, warm, camera, goal, sparks = [] }) {
    const how_ = lens ? ROW.lens : ROW.flat; if (how_ !== this.how) this.bubble.says = ''; this.how = how_; this.rim = camera ? Math.tan((camera.fov * Math.PI) / 360) * camera.aspect : 9; const { how } = this; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); const [bx, by, bz] = this.at(1); const long = (this.line(t)?.text.length ?? 0) > 24; this.talk(t, null, null, { x: bx, y: by + how.bubble * how.size, z: bz - 0.02, size: how.wide, /* a long question takes two lines, so its letters stay large */ most: long ? 2 : how.lines, px: long ? 96 : how.letters });
    for (const [x, y, z, s, k] of warm) this.halo.add(x, y, z, s, s, '#ffe3a6', 0.34 * k); for (const [x, y, z, s, k, hue] of sparks) this.halo.add(x, y, z, s, s, hue ?? '#ffc766', k);
    if (this.playing && t > W) { const big = !this.won?.alone, [cx, cy, cz] = this.at(this.step.game.right); A.set(cx, cy, cz + 0.04); this.burst(t - W - 0.05, A, big ? 44 : 32, 0.4 * this.how.size); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } const [x, y, z] = goal(ASKS.indexOf(this.step.act)); B.set(x, y, z); this.spark((t - W - FLY) / FLIGHT, A, B); this.burst(t - W - FLY - FLIGHT, B, 18, 0.32); } this.fire.end(); this.halo.end();
  }
  /** A small golden light with a tail, in a bow from the card to the boat. */
  spark(k, from, to) { if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.5), Math.max(from.y, to.y) + 0.12, mix(from.z, to.z, 0.5)]; for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.024; if (q <= 0 || q > 1) continue; const e = q * q * (3 - 2 * q) * 0.55 + q * 0.45, m = 1 - e, p = ['x', 'y', 'z'].map((c, n) => m * m * from[c] + 2 * m * e * mid[n] + e * e * to[c]), fade = (1 - i / 13) ** 1.4, s = i ? 0.10 * fade : 0.16; this.halo.add(...p, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(p[0], p[1], p[2] + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); } }
  at(i) { const { eye, how = ROW.flat, rim = 9 } = this, half = how.apart + 0.2 * how.size, x = how.x; void half; void rim; return [eye[0] + x - (this.step?.act === 'birds' ? 0.17 : 0) + (i - 1) * how.apart, eye[1] + how.y + (this.step?.act === 'takeout' || this.step?.act === 'birds' ? (how === ROW.lens ? 0.18 : 0.085) : 0), eye[2] + how.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t > from ? 0.5 + 0.5 * pop(t, from, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.5, 0.2) : 0, size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = size > 0.01; const [x, cy, cz] = this.at(i), y = cy - 0.05 * sink - 0.06 * leave + 0.02 * big + 0.007 * Math.sin(this.last * 1.6 + i * 1.3), z = cz + (this.how === ROW.lens ? 0.04 * big - 0.1 * sink : 0); /* on a flat screen nearer and further would slide it to the side */
    // One that does not fit shakes its head, kindly.
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.42 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(Math.max(0.001, this.how.size * size * (1 - 0.14 * sink) * (1 + 0.07 * card.warm + 0.08 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - 0.06, z); card.hit.object3D.scale.setScalar(this.how.size); }
    if (!group.visible || !game) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine; pale.visible = sink > 0.01; pale.material.opacity = 0.62 * sink; if (shine > 0.02) this.halo.add(x, y, z - 0.05, 0.8 * this.how.size, 0.8 * this.how.size, '#ffb02e', 0.5 * shine);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + mix(0.004, 0.996, was.getX(k))) / COLS, (ROWS - 1 - Math.floor(f / COLS) + mix(0.004, 0.996, was.getY(k))) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink); const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 16, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 200)?.step ?? 200) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.4, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8 } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.15, to: Infinity }; }
  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
