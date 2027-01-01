/**
 * The game of "Three-letter words" (nauka.js): "Which letter?" One letter of the word is gone, a wooden frame stands there; three letters on round boards come up.
 * The right one jumps into the word and lights a lantern on the boat; one that does not fit shakes its head and steps back; the right one answers by itself.
 *
 * What is remembered, how a card is chosen, bubble, sparkles and bells: jadukhel.js. The letters are the browser's own, from the file of the captions.
 * Every sentence comes from ASK in tools/build/teenakshar.js. Registers nothing.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { place } from './terrain.js';
import { as, finished as made } from './finish-kit.js';
import { after, clamp01, during, mix, quiet, smooth } from './nauka-stuff.js';

const pop = (t, from, over) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; }, R = 0.17, RISE = 0.7, FLY = 0.15, FLIGHT = 0.75, A = new THREE.Vector3(), B = new THREE.Vector3();
/** Where the middle card stands from the child's eyes, how far apart they are, how large; the bubble. On a flat screen, and through a headset. */
const ROW = { flat: { x: 1.78, y: -0.46, z: -1.80, apart: 0.545, size: 1.25, bubble: [1.78, 0.03, -1.83, 1.0], px: 128, most: 1 }, lens: { x: 0.06, y: -0.86, z: -1.75, apart: 0.55, size: 1.25, bubble: [0.06, -0.53, -1.78, 0.66], px: 128, most: 1 } };

/** The row on a flat screen: a narrow window pushes it in, so that the last card stays whole. */
const rows = new Map(), flatRow = (aspect) => { const key = Math.round(aspect * 50); if (!rows.has(key)) { const low = clamp01((1.76 - key / 50) / 0.28), /* a tall window shows all of it larger already */ f = { ...ROW.flat, size: mix(1.25, 1.0, low), apart: mix(0.545, 0.44, low) }, x = Math.min(f.x, 0.824 * (key / 50) * -f.z - 0.07 - f.apart - (R + 0.042) * f.size); /* a tall window has room below the thing: the row goes there */ rows.set(key, { ...f, x, y: f.y - 0.26 * low, bubble: [x, f.bubble[1] - 0.29 * low, f.bubble[2], mix(f.bubble[3], 0.80, low)] }); } return rows.get(key); };

export class Aksharkhel extends Khel {
  constructor({ el, root, eye }) { super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.eye = eye; this.paper.visible = false; this.build(); this.bubble.mesh.renderOrder = 22; }
  build() {
    const back = made([...as('wood', { geometry: new THREE.CylinderGeometry(R + 0.022, R + 0.022, 0.03, 40), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#b9793f', shade: [0.92, 1.05] }), ...as('plain', { geometry: new THREE.CylinderGeometry(R, R, 0.03, 40), matrix: place(0, 0, -0.006, { rx: Math.PI / 2 }), color: '#fff2d2', shade: [0.98, 1.0] })]), rim = new THREE.CylinderGeometry(R + 0.042, R + 0.042, 0.01, 40).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), board = quiet(i ? new THREE.Mesh(back.geometry, back.material) : back), text = sheet(384, 384, R * 1.9, R * 1.9, 21), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))); text.mesh.position.z = 0.016; glow.position.z = -0.026; board.renderOrder = 20; group.add(board, text.mesh, glow); group.visible = false; group.rotation.order = 'YXZ'; this.root.add(group); const card = { i, group, text, glow, hands: [], warm: 0, over: new Set(), says: '' }; card.hit = this.target(card); this.cards.push(card); }
  }
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i), only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = mesh.receiveShadow = false; mesh.visible = false; };
    box.setAttribute('geometry', { primitive: 'box', width: 0.42, height: 0.42, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i; box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  see(number, step, t, lang) { letters('hi'); letters(lang); super.see(number, { ...step, length: (step.asks ?? step.length) * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  get ready() { return letters('hi').ready; }
  at(i) { const { eye, how = ROW.flat } = this; return [eye[0] + how.x + (i - 1) * how.apart, eye[1] + how.y, eye[2] + how.z]; }
  /** How far the right letter has flown from its card to its place in the word: 0 on the card, 1 there. */
  flown(t) { return smooth((t - this.right - FLY) / FLIGHT); }
  get landed() { return this.right + FLY + FLIGHT; }
  show(t, dt, { lens, eye, lamp }) {
    this.eye = eye; const how = lens ? ROW.lens : flatRow(this.el.sceneEl.camera?.aspect || 1.78); if (how !== this.how) this.bubble.says = ''; this.how = how; const [bx, by, bz, size] = how.bubble, W = this.right, own = this.playing && t > this.yours; this.fire.begin(); this.halo.begin(); this.cards.forEach((c) => this.card(c, own ? t : 0, dt)); this.talk(t, null, null, { x: eye[0] + bx, y: eye[1] + by, z: eye[2] + bz, size, most: how.most, px: how.px });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.06; if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } B.set(...lamp); this.spark((t - this.landed - 0.1) / 1.1, this.from ?? A, B); this.burst(t - this.landed - 1.2, B, 18, 0.34); } this.fire.end(); this.halo.end();
  }
  spark(k, from, to) { if (k <= 0 || k > 1.3) return; for (let i = 11; i >= 0; i -= 1) { const q = k - i * 0.026; if (q <= 0 || q > 1) continue; const e = smooth(q), m = 1 - e, f = (1 - i / 12) ** 1.4, s = (i ? 0.10 * f : 0.16) * 1.3, y = mix(from.y, to.y, e) + 0.5 * 4 * e * m * 0.6; this.halo.add(mix(from.x, to.x, e), y, mix(from.z, to.z, e), s * 1.5, s * 1.5, '#ffb43a', i ? 0.6 * f : 0.95); this.fire.add(mix(from.x, to.x, e), y, mix(from.z, to.z, e) + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * f : 1, k * 4 + i); } }
  card(card, t, dt) {
    const { i, group, glow, text } = card, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.5), leave = after(t, mine ? W + FLY + 0.25 : W, 0.4), size = up * (1 - leave); card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 11); group.visible = size > 0.01; const [x, cy, cz] = this.at(i), y = cy - 0.16 * (1 - clamp01(up)) - 0.05 * sink - 0.05 * leave + 0.007 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.08 * sink; group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.45 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(Math.max(0.001, this.how.size * size * (1 - 0.16 * sink) * (1 + 0.08 * card.warm))); if (card.hit.object3D) { card.hit.object3D.position.set(x, y, z); card.hit.object3D.scale.setScalar(this.how.size); }
    if (!group.visible || !game) return; const shine = Math.max(card.warm, mine ? during(t, W, W + 0.6, 0.1) : 0); glow.visible = shine > 0.02; glow.material.opacity = shine; text.mesh.material.opacity = mix(1, 0.4, sink) * (mine ? 1 - after(t, W + FLY, 0.12) : 1); const says = game.cards[i], ink = letters('hi'); if (card.says !== says && ink.ready) { const { c, canvas, map } = text; c.clearRect(0, 0, 384, 384); const set = fit(c, says, 'hi', 330, 330, 210, 1); if (set) write(c, set, canvas.width / 2, canvas.height / 2, '#2b2350'); map.needsUpdate = true; card.says = says; }
  }
  line(t) { const E = this.yours, W = this.right, { game } = this; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.2, to: Math.min(W + 3.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.2 ? { text: game.wrong, from: X + 0.1, to: X + 2.2 } : { text: game.ask, from: t >= X ? X + 2.2 : E + 0.15, to: Infinity }; }
}
