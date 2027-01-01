/**
 * The game of "My family" (kutumb.js), "Who is this?", and the small frames on the wall that fill with the faces of the family.
 *
 * After some of the acts one small thing is asked, and three cards come up on the calm side of the room: faces of these very people and one short word each,
 * so a child who cannot read can play. The right one flies into its frame on the wall and stays there. A card that does not fit only shakes its head, grows
 * pale and steps back. Nobody has to play: the right card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the bubble, sparkles, bells). The faces are photographs of the
 * people of the lesson, on one sheet (textures/kutumb_cards.webp, tools/build/kutumb-cards.js). Every sentence comes from GAME in tools/build/myfamily.js.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { WHO } from './kutumb-acts.js';
import { ROOM } from './kutumb-ghar.js';
import { softBox } from './finish-kit.js';
import { after, clamp01, during, mix, picture, quiet, shady, smooth } from './kutumb-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** How deep the cards stand, how high the row is, where the question begins above it. */
const DEEP = -1.9, ROW = 0.95, OVER = 1.27;
const RISE = 0.7, INK = '#4a2211', SIDE = 0.58, HIGH = 0.5, LABEL = 0.17, FLY = 0.35, FLIGHT = 1.1, A = new THREE.Vector3(), B = new THREE.Vector3();
/** Which small frame belongs to whom (one that nobody stands before when it fills); and in which step it fills by itself, from which second (the others fill when they are found in the game). */
const FRAME = { meena: 0, mother: 5, father: 7, dadi: 4, dada: 2, raju: 1, rani: 6, baby: 3 }, OWN = { meena: [0, 5.2], mother: [1, 5.6], father: [2, 8.2], dada: [4, 7.4] };
/** Which part of the sheet shows whom: [left, low, wide, high]. */
const cell = (who) => { const i = WHO.indexOf(who); return [(i % 4) / 4, i < 4 ? 0.5 : 0, 0.25, 0.5]; };
/** A flat plate with round corners. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ShapeGeometry(s, 6), p = g.getAttribute('position'), uv = g.getAttribute('uv'); for (let i = 0; i < p.count; i += 1) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };

export class ParivarKhel extends Khel {
  /** `column()`: from where to where the calm column at the left goes (kutumb.js). */
  constructor({ el, root, set, plan, column }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.column = column; this.paper.visible = false; this.plan = plan; this.map = picture('kutumb_cards.webp'); this.faceOn = new THREE.MeshBasicMaterial({ map: this.map, fog: false, toneMapped: false }); this.build(); this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 9;
    /* a photograph has its own light already */ this.print = new THREE.MeshBasicMaterial({ map: this.map, color: '#f3eadc', toneMapped: false, fog: false }); const [w, h] = ROOM.small; this.portraits = WHO.map((who) => { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv'), [x, y, cw, ch] = cell(who), tall = 0.7 /* only the face, as large as the frame holds */, part = (w / h) * (336 / 384) * tall; for (let i = 0; i < 4; i += 1) uv.setXY(i, x + cw * (0.5 + (uv.getX(i) - 0.5) * part), y + ch * (1 - tall * (1 - uv.getY(i)))); const m = shady(new THREE.Mesh(g, this.print), false, false); m.visible = false; set.add(m); return m; });
    /* the picture of them all, for the large frame; and a second frame, empty, for the family of the child */ this.whole = picture('kutumb_family.webp'); this.family = shady(new THREE.Mesh(new THREE.PlaneGeometry(...ROOM.frameSize), new THREE.MeshBasicMaterial({ map: this.whole, color: '#f3eadc', toneMapped: false, fog: false, transparent: true })), false, false); this.family.position.set(ROOM.frame[0], ROOM.frame[1], ROOM.back + 0.018); this.family.visible = false; set.add(this.family);
    { const g = this.yours2 = new THREE.Group(), wood = this.wood = new THREE.MeshStandardMaterial({ map: picture('kutumb_wood.webp', { repeat: true }), color: '#ffe2c0', roughness: 0.5, envMapIntensity: 0.9 }), paper = this.empty = new THREE.MeshStandardMaterial({ color: '#fff3d8', roughness: 0.9, emissive: '#ffcf80', emissiveIntensity: 0.25 }), W2 = 0.72, H2 = 0.56, T = 0.06, bar = (bw, bh, x, y) => { const m = shady(new THREE.Mesh(softBox(bw, bh, 0.05, 0.012), wood), false, false); m.position.set(x, y, 0.01); g.add(m); }; bar(W2 + T, T, 0, H2 / 2); bar(W2 + T, T, 0, -H2 / 2); bar(T, H2, -W2 / 2, 0); bar(T, H2, W2 / 2, 0); const plate = shady(new THREE.Mesh(new THREE.PlaneGeometry(W2, H2), paper), false, false); g.add(plate); g.visible = false; root.add(g); }
    /* in which step each one is asked for */ this.found = {}; plan.steps.forEach((s, i) => { if (s.game) this.found[WHO[s.game.cards[s.game.right]]] = i; });
  }
  build() {
    const board = round(SIDE + 0.05, HIGH + LABEL + 0.075, 0.07), photo = round(SIDE - 0.01, HIGH, 0.05), rim = round(SIDE + 0.1, HIGH + LABEL + 0.125, 0.09), back = this.backOn = new THREE.MeshBasicMaterial({ color: '#fff6e0', fog: false, toneMapped: false, transparent: true });
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), plate = quiet(new THREE.Mesh(board, back.clone())), face = quiet(new THREE.Mesh(photo.clone(), this.faceOn.clone())), text = sheet(768, 224, SIDE, SIDE * 0.2917, 10), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffb92a', fog: false, toneMapped: false, transparent: true, depthWrite: false })));
      face.material.transparent = true; face.userData.uv = face.geometry.getAttribute('uv').clone(); plate.position.y = -LABEL / 2; face.position.z = 0.006; text.mesh.position.set(0, -HIGH / 2 - LABEL / 2 - 0.004, 0.008); glow.position.set(0, -LABEL / 2, -0.008); plate.renderOrder = 8; face.renderOrder = 9; glow.renderOrder = 7; group.add(plate, face, text.mesh, glow); group.visible = false; this.root.add(group);
      const card = { i, group, plate, face, text, glow, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: SIDE + 0.04, height: HIGH + LABEL + 0.06, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Three cards in one straight row, flat to the child's eyes, in the column: the middle one, how far apart, how large. The question stands above them. */
  get where() { const [a, b] = this.column(), gap = (b - a) / 3, P = this.place ??= { ask: [0, 0, 0] }; P.x = (a + b) / 2; P.y = ROW; P.z = DEEP; P.gap = gap; P.size = Math.min(0.64, gap / (SIDE + 0.09)); P.wide = b - a; P.ask[0] = P.x; P.ask[1] = OVER + 0.0; P.ask[2] = 0.8; return P; }
  see(number, step, t, lang) { letters(lang); super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** What the family does about it: `ask` 0 to 1 while a card is to be chosen, `glad` after the right one, `no` just after one that does not fit; `to`: the card a pointer is on, or none. */
  mood(t) { if (!this.playing) return { ask: 0, glad: 0, no: 0, to: null }; const E = this.yours, W = this.right, X = this.wrong, on = this.cards.findIndex((c) => c.warm > 0.4); return { ask: during(t, E + 0.2, Math.min(W + 0.6, 1e6), 0.5), glad: W < Infinity ? during(t, W + 0.15, W + 3.4, 0.3, 0.7) : 0, no: X < Infinity ? during(t, X + 0.1, X + 1.2, 0.2, 0.3) : 0, to: on >= 0 ? this.at(on) : null }; }
  /** How far the picture of `who` has come to its frame in step `i`: 0 to 1, more than 1 when it hangs there; those of the steps before hang there. */
  hangs(who, i, t) { const own = OWN[who], n = own ? own[0] : this.found[who] ?? 99; if (i > n) return 2; if (i < n) return 0; if (own) return t < own[1] ? 0 : 1 + clamp01((t - own[1]) / 0.5); return this.playing ? clamp01((t - this.right - FLY) / FLIGHT) + (t > this.right + FLY + FLIGHT ? 1 : 0) : 0; }

  show(i, t, dt, set, props) {
    { const k = props.picture, f = this.family; f.visible = k > 0.01; f.material.opacity = k; f.scale.setScalar(0.94 + 0.06 * k); const y = props.yours, g = this.yours2; g.visible = y > 0.01; if (g.visible) { const [a, b] = this.column(), s = Math.min(1, (b - a - 0.06) / 0.84) * (0.4 + 0.6 * pop(y, 0, 1)); g.position.set((a + b) / 2, 1.0 + 0.012 * Math.sin(this.last * 1.4), DEEP); g.scale.setScalar(s); g.rotation.set(0, 0.16 + 0.04 * Math.sin(this.last * 0.9), 0.012 * Math.sin(this.last * 1.1) + 0.16 * (props.wave ?? 0)); this.empty.emissiveIntensity = 0.22 + 0.1 * Math.sin(this.last * 2.2); } }
    const P = this.where; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, null, null, { x: P.ask[0], y: P.ask[1], z: P.z, size: P.ask[2] }); let to = null;
    WHO.forEach((who, n) => {
      const m = this.portraits[n], k = this.hangs(who, i, t), [x, y] = ROOM.smalls[FRAME[who]], z = ROOM.back + 0.02; m.visible = k > 0.001; if (!m.visible) return; B.set(x, y, z); if (OWN[who]) { const s = Math.min(1, k - 1), up = s >= 1 ? 1 : 0.55 + 0.45 * pop(s, 0, 1); m.position.copy(B); m.scale.setScalar(up); m.rotation.y = 0; if (i === OWN[who][0]) { A.copy(B); set.localToWorld(A); A.z += 0.06; this.burst(t - OWN[who][1], A, 18, 0.24); } return; }
      if (k > 1) { m.position.copy(B); m.scale.setScalar(1); m.rotation.y = 0; if (i === this.found[who]) to = B.clone(); return; }
      /* small it goes up behind the plate with the words, then over all heads to its frame, and grows on the way */ to = B.clone(); const [cx, cy, cz] = this.at(this.step.game.right), e = smooth(k), q = 1 - e, a = set.worldToLocal(A.set(cx, cy, cz - 0.03)); m.position.set(q * q * a.x + 2 * q * e * a.x + e * e * x, q * q * a.y + 2 * q * e * (a.y + 0.85) + e * e * y, q * q * a.z + 2 * q * e * (a.z - 0.06) + e * e * z); m.scale.setScalar(mix(0.32, 1, smooth((e - 0.25) / 0.6))); m.rotation.y = 0.5 * Math.sin(Math.PI * e);
    });
    if (this.playing && t > W) { const big = !this.won?.alone; A.set(...this.at(this.step.game.right)); A.z += 0.08; this.burst(t - W - 0.05, A, big ? 40 : 30, 0.4); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } if (to) { set.localToWorld(to); to.z += 0.06; this.burst(t - W - FLY - FLIGHT, to, 20, 0.28); } }
    this.fire.end(); this.halo.end();
  }
  /** The question's plate: as wide as the column allows, no wider. */
  drawBubble(text) { const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, most = Math.min(W - 60, ((this.where.wide * 1.04) / this.where.ask[2] / 1.6) * W), pad = 40; c.clearRect(0, 0, W, H); const set = fit(c, text, this.lang, most - pad * 2.4, H - pad * 2.6, 128, 3); if (!set) return; const w = Math.max(460, set.wide + pad * 2.4), h = set.step * set.lines.length + pad * 1.5, y = H - 24 - h; c.lineWidth = 13; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round'; c.beginPath(); c.roundRect((W - w) / 2, y, w, h, 60); c.stroke(); c.fill(); write(c, set, W / 2, y + h / 2, INK); map.needsUpdate = true; }
  at(i) { const P = this.where; return [P.x + (i - 1) * P.gap, P.y, P.z]; }

  card(card, t, dt) {
    const { i, group, plate, glow, face, text } = card, P = this.where, E = this.yours, W = this.right, game = this.playing ? this.step.game : null, mine = i === game?.right, f = game?.cards?.[i] ?? 0;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = t ? clamp01((t - E - RISE - i * 0.13) / 0.5) : 0, up = t ? pop(t, E + RISE + i * 0.13, 0.5) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.3, 0.5) : after(t, W, 0.45), big = mine ? during(t, W, W + 1.7, 0.2) : 0;
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); const [cx, cy, cz] = this.at(i), clear = Math.min(1, rise * 2.2) * (1 - leave) * mix(1, 0.42, sink); group.visible = clear > 0.01; const x = cx, y = cy - 0.05 * sink + 0.02 * big + 0.006 * Math.sin(this.last * 1.6 + i * 1.3), z = cz - 0.06 * sink + 0.04 * big;
    // One that does not fit shakes its head, kindly, and grows pale.
    group.position.set(x, y, z); group.rotation.set(0, sink > 0 ? 0.4 * Math.sin((t - miss) * 10) * Math.exp(-(t - miss) * 2.2) : 0, 0); group.scale.setScalar(P.size * (0.5 + 0.5 * up) * (1 - 0.1 * sink) * (1 + 0.05 * card.warm + 0.07 * big));
    if (card.hit.object3D) { card.hit.object3D.position.set(x, y - LABEL * 0.5 * P.size, z); card.hit.object3D.scale.setScalar(P.size); }
    if (!group.visible || !game) return; for (const m of [plate, face, text.mesh]) m.material.opacity = clear; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv, [a, b, w, h] = cell(WHO[f]); for (let k = 0; k < uv.count; k += 1) uv.setXY(k, a + w * was.getX(k), b + h * was.getY(k)); uv.needsUpdate = true; }
    const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, s, 1), least = Math.min(...game.cards.map((q) => (one(this.game.names[q], 186)?.step ?? 186) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null; if (t >= W) return { text: game.yes, from: W + 0.12, to: Math.min(W + 3.2, this.long - 0.15) }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.6, to: Infinity }; }
  remove() { super.remove(); this.family.geometry.dispose(); this.family.material.dispose(); this.whole.dispose(); for (const m of this.yours2.children) m.geometry.dispose(); this.wood.map.dispose(); this.wood.dispose(); this.empty.dispose(); this.faceOn.dispose(); this.backOn.dispose(); this.print.dispose(); this.map.dispose(); for (const m of this.portraits) m.geometry.dispose(); for (const c of this.cards) for (const m of [c.plate, c.face, c.glow]) { m.geometry.dispose(); m.material.dispose(); } }
}
