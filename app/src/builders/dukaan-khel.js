/**
 * The game of "Our money" (dukaan.js): "Which one is five rupees?", and paying the shopkeeper. (khel: game.)
 *
 * The answers are no pictures: the lesson's own coins and notes hop out of their groove on small trays of dark velvet (dukaan-sawaal.js: when and where; dukaan-acts.js:
 * how). For paying, three coins stand on the felt and are touched themselves. A right answer sends a sweet into the girl's jar. One that does not fit shakes its head
 * and goes home; nothing is red, nothing is crossed out. Nobody has to play: the right one comes by itself.
 *
 * What is remembered, how something is chosen, bubble, sparkles and bells are those of the magic words (jadukhel.js). Every sentence comes from tools/build/coins.js.
 * Registers nothing.
 */
import { Khel, fit, letters, sheet, write } from './jadukhel.js';
import { FELT, WOOD, block, mesh, of, set as put } from './dukaan-dhatu.js';
import { TRAY } from './dukaan-sawaal.js';
import { clamp01, quiet, shady } from './dukaan-stuff.js';

/** Where the question stands, in the metres of the shop: the middle of the bubble's lower edge, how large, how wide its rows may be. Never before a face, a name or an answer. */
const ASK = { coin10: [0.545, 1.700, -0.90, 0.80], note: [0.545, 1.700, -0.90, 0.80], price: [1.010, 1.690, -0.98, 0.72, 0.70], pay: [0.820, 1.590, -0.94, 0.76, 0.80] };
const A = new THREE.Vector3(), B = new THREE.Vector3();

export class DukaanKhel extends Khel {
  /** `set`: the shop; `stuff`: its one material; `acts`: what happens (dukaan-acts.js); `coins`: the coins as they hang in the shop. */
  constructor({ el, root, set, stuff, plan, acts, coins }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.set = set; this.plan = plan; this.acts = acts; this.coins = coins; this.bubble.mesh.renderOrder = 19; this.bubble.mesh.material.depthTest = false; this.make(stuff);
  }
  build() {}
  make(stuff) {
    const { w, h, thick, money, word, label } = TRAY, wine = of('#6a1e30', 0.96, 0, FELT), wood = of('#6f4429', 0.5, 0, WOOD), self = this; this.gold = new THREE.MeshBasicMaterial({ color: '#ffc23a', fog: false, toneMapped: false, transparent: true, depthWrite: false }); this.halfGlow = new THREE.PlaneGeometry(w + 0.022, h + 0.022);
    for (let i = 0; i < 3; i += 1) {
      const tray = new THREE.Group(), board = mesh(stuff, put(block(w, h, thick, 0.007, wood, { grain: 0 }), { at: [0, h / 2, 0] }), put(block(w - 0.024, h - label - 0.026, 0.004, 0, wine), { at: [0, money, thick / 2 + 0.0006] })), text = sheet(512, 192, w - 0.014, ((w - 0.014) * 192) / 512, 6), glow = quiet(new THREE.Mesh(this.halfGlow, this.gold.clone())); shady(board, false, true); text.mesh.position.set(0, word, thick / 2 + 0.0012); glow.position.set(0, h / 2, -thick / 2 - 0.002); glow.visible = false; tray.rotation.order = 'YXZ'; tray.add(board, text.mesh, glow); tray.visible = false; this.set.add(tray);
      const card = { i, tray, board, text, glow, hands: [], warm: 0, over: new Set(), says: '', get group() { return self.coinOf(i) ?? tray; } }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** The coin that is answer `i` when one pays; else nothing. */
  coinOf(i) { const s = this.step; return s?.act === 'pay' && s.game && this.last >= this.yours ? this.coins[Number(this.list[i].slice(4))] : null; }
  /** A plain box nobody sees that the ray meets, there only while its answer can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'), open = () => this.open(card.i); box.setAttribute('geometry', { primitive: 'box', width: 1, height: 1, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (open()) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => { if (open()) this.choose(card.i); }); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** Look at the clock before anybody is moved; tells the acts how the question of this step stands. */
  see(i, t, lang) {
    letters(lang); const { acts } = this, s = this.plan.steps[i], g = s.game, E = g ? acts.yours(i) : Infinity; this.list = g?.cards ?? []; if (acts.play && acts.play.i !== i) acts.was = acts.play; super.see(i + 1, { act: s.act, length: (s.length - acts.late(i)) * 1000, ...(g ? { game: { right: g.right, [lang]: { ...g[lang], cards: g.cards } } } : {}) }, t, { yours: E }, lang);
    acts.play = g ? { i, E, W: this.right, right: g.right, miss: g.cards.map((_, c) => this.picks.find((p) => p.i === c && !p.right)?.at ?? Infinity) } : null;
  }
  /** `q`: the moment, as the acts tell it; `from`: the head of him who asks, in the metres of the shop. */
  show(q, t, dt, from) {
    this.fire.begin(); this.halo.begin(); const { set } = this, k = set.scale.x, room = (p, out) => out.set(p[0], p[1], p[2]).multiplyScalar(k).add(set.position), pay = this.step.act === 'pay';
    this.cards.forEach((card) => {
      const { i, tray, glow, hit } = card, o = q.trays[i], on = this.open(i); card.warm += ((card.over.size && on ? 1 : 0) - card.warm) * Math.min(1, dt * 9); tray.visible = !!o && o.size > 0.02; const c = pay && this.playing ? q.coins[Number(this.list[i].slice(4))] : null;
      if (hit.object3D) { const S = o ? o.size : 1; if (c) { room(c.at, A); hit.object3D.scale.set(c.r * 2.1 * k, c.r * 2.1 * k, 1); } else { room(o ? [o.at[0], o.at[1] + (TRAY.h / 2) * S, o.at[2] + 0.012] : [0, -9, 0], A); hit.object3D.scale.set((TRAY.w + 0.02) * S * k, (TRAY.h + 0.02) * S * k, 1); } hit.object3D.position.copy(A); }
      if (c && card.warm > 0.02) { room([c.at[0], c.at[1], c.at[2] - 0.03], B); this.halo.add(B.x, B.y, B.z, c.r * 3.3 * k, c.r * 3.3 * k, '#ffb93a', 0.8 * card.warm); } if (!tray.visible) return;
      const shine = Math.max(card.warm, o.yes); tray.position.set(...o.at); tray.rotation.set(-TRAY.lean, o.yaw, 0); tray.scale.setScalar(o.size * (1 + 0.04 * card.warm)); glow.visible = shine > 0.02; glow.material.opacity = shine; this.write(card);
    });
    { const p = ASK[this.step.act] ?? ASK.note, eye = 0, f = room(from, A), fx = f.x, fz = f.z; const worn = this.step.act === 'price' && (this.el.sceneEl.is('vr-mode') || this.set.scale.x > 1.05); /* through a round lens it stands further in, above him */ room(worn ? [p[0] - 0.20, p[1] + 0.13, p[2]] : p, B); { /* in a narrow window it moves in, so that it is whole */ const cam = this.el.sceneEl.camera, far = 0.22 - B.z; if (!this.el.sceneEl.is('vr-mode')) B.x = Math.min(B.x, Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * far * 0.975 - ((this.bubble.wide ?? 0.6) / 2) * p[3] * k); } const near = (B.z - 0.22) / (fz - 0.22 || -1), x = eye + (fx - eye) * near; this.talk(t, { x }, { x }, { x: B.x, y: B.y, z: B.z, size: p[3] * k, wide: p[4] }); }
    for (const [x, y, z, r, k0] of q.warm ?? []) this.halo.add(x, y, z, r * 3, r * 3, '#ffc65a', 0.42 * k0);
    // Sparkles: where money glints, round a right answer, behind the sweet that flies.
    for (const [x, y, z, s, spin] of q.glints) { room([x, y, z], A); this.fire.add(A.x, A.y, A.z, s * k, s * k, '#fff1c4', 1, spin * 0.8); this.halo.add(A.x, A.y, A.z - 0.01, s * k * 1.3, s * k * 1.3, '#ffd56a', 0.45); }
    if (this.playing && t > this.right) { const big = !this.won?.alone, W = this.right, o = q.trays[this.step.game.right], at = o ? [o.at[0], o.at[1] + TRAY.money * o.size, o.at[2] + 0.05] : pay ? [-0.25, 0.98, -0.30] : null; if (at && (o || t - W < 1.2)) { room(at, A); this.burst(t - W - 0.05, A, big ? 40 : 30, 0.24 * k); } if (!this.rang) { this.rang = true; if (t - W < 0.5 && at) this.chime(room(at, A), big); } }
    if (q.treat) { const s = q.treat.at; if (s) for (let n = 1; n < 7; n += 1) { const e = clamp01(q.treat.k - n * 0.03); if (e > 0) { room(q.treat.way(e), A); this.fire.add(A.x, A.y, A.z - 0.01, 0.05 * k * (1 - n / 8), 0.05 * k * (1 - n / 8), '#ffd98a', 0.7 * (1 - n / 7), n + t * 3); } } }
    this.fire.end(); this.halo.end();
  }
  /** The word or number on a tray, in the language of the class: all three of one size. */
  write(card) {
    const names = this.game?.names; if (!names) return; const says = `${this.lang}|${names}`, face = letters(this.lang); if (card.says === says || (face && !face.ready)) return; card.says = says; const { c, canvas, map } = card.text, one = (w, s) => fit(c, w, this.lang, canvas.width - 20, canvas.height - 6, s, 1), least = Math.min(...names.map((w) => one(w, 150)?.size ?? 150)), set = one(names[card.i], least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, '#ffe9bd'); map.needsUpdate = true;
  }
  /** A cream plate with a tail, its rows no wider than there is room beside him; remembers how wide it is. */
  drawBubble(text, tail, { wide = 1.3 }) {
    const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, per = W / 1.6, foot = 0.12 * per, pad = 44, set = fit(c, text, this.lang, Math.min(W - 150, wide * per), H - foot - pad * 1.5 - 24, 124, 2); c.clearRect(0, 0, W, H); if (!set) return;
    const w = Math.max(420, set.wide + pad * 2.4), h = set.step * set.lines.length + pad * 1.4, x = (W - w) / 2, y = H - foot - h, tx = W / 2 + Math.max(-w / 2 + 110, Math.min(w / 2 - 110, (tail ?? 0) * per)), tip = tx + Math.sign(tail || 0.01) * 34, root = y + h - 12; this.bubble.wide = w / per; c.lineWidth = 14; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round';
    const wedge = () => { c.beginPath(); c.moveTo(tx - 54, root); c.lineTo(tip, H - 8); c.lineTo(tx + 54, root); c.closePath(); }; if (tail !== null) { wedge(); c.stroke(); } c.beginPath(); c.roundRect(x, y, w, h, 64); c.stroke(); c.fill(); if (tail !== null) { wedge(); c.fill(); } write(c, set, W / 2, y + h / 2, '#3b2340'); map.needsUpdate = true;
  }
  /** Which line is up at second `t`. */
  line(t) { const E = this.yours, W = this.right, G = this.game; if (!this.playing || !G) return null; if (t >= W) return { text: G.yes, from: W + 0.12, to: W + 3.3 }; const X = this.wrong; return t >= X && t < X + 2.2 ? { text: G.wrong, from: X + 0.1, to: X + 2.2 } : { text: G.ask, from: t >= X ? X + 2.2 : E + 0.2, to: Infinity }; }
  remove() { super.remove(); this.halfGlow.dispose(); this.gold.dispose(); for (const c of this.cards) { c.glow.material.dispose(); c.text.map.dispose(); } }
}
