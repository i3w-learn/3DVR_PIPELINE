/**
 * The game of "The Thirsty Crow": "Help him think".
 *
 * After five beats of the story one small thing is asked, and three round cards rise in one row
 * with a picture and a word, so that a child who cannot read can play. For the right one a
 * spark flies to the old wall, and a shining pebble lies there: five questions, five pebbles.
 * A wrong card is kind and goes away. Nobody has to play: the right card lights by itself.
 * In steps 7 and 8 there are no cards; there the child touches the pebbles themselves
 * (dopahar-kankar.js), and a small bubble says so.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the
 * bubble, the sparkles, the bells). The pictures are photographs of the lesson's own things and
 * of real models, on one sheet (textures/dopahar_cards.jpg, by tools/build/dopahar-cards.js).
 * Every sentence comes from GAME in tools/build/storycrow.js. Registers nothing.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox } from './finish-kit.js';
import { place } from './terrain.js';
import { SEAT, after, clamp01, during, mix, quiet, smooth, some, stone } from './dopahar-stuff.js';

/** From half its size to all of it, a little over and back. */
export const grown = (t, from, long = 0.4) => { const k = clamp01((t - from) / long); return 0.5 + 0.5 * (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); };
/** Three cards in one straight row, left of him; in a headset low and near before the child, lying back a little. */
const CARD = { side: -0.655, x: 0.4, y: 1.355, z: -0.86, r: 0.165, size: 0.94, lean: 0.02 }, LOW = { side: 0, x: 0.265, y: 0.81, z: -0.68, size: 0.72, lean: -0.42 }, RISE = 0.7, INK = '#5b2410', COLS = 6, ROWS = 3, BOX = 0.8667;
/** How loud a plop is beside the voice. */
const PLOP = 0.2;
/** From the card to the wall: when the spark leaves, and how long it flies. */
const FLY = 0.35, FLIGHT = 1.05;
/** Where the five shining pebbles lie, in the set. */
export const GIFTS = [0, 1, 2, 3, 4].map((n) => [3.36 + 0.165 * n, SEAT.ledge[1] + 0.05, -2.262]);
const HUES = ['#ffcf4a', '#ff9f6b', '#8fe0c8', '#9cc4ff', '#f7a6d0'];
const A = new THREE.Vector3(), B = new THREE.Vector3();

export class CrowKhel extends Khel {
  constructor({ el, root, set, steps }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.bubble.mesh.material.depthTest = false; this.bubble.mesh.renderOrder = 21; this.order = steps.filter((s) => s.game?.right !== undefined).map((s) => s.number);
    const map = this.map = new THREE.TextureLoader().load('assets/textures/dopahar_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
    const g = stone(5, 0.052, { detail: 3, rough: 0.05, sx: 1.12, sy: 0.84 }), m = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0, envMapIntensity: 1.6 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float f_ = pow(1.0 - max(0.0, dot(normalize(normal), normalize(vViewPosition))), 2.0); totalEmissiveRadiance += diffuseColor.rgb * (0.34 + 0.5 * f_); }'); }; m.customProgramCacheKey = () => 'dopahar-gift';
    this.gifts = quiet(new THREE.InstancedMesh(g, m, 6), true, true); this.gifts.frustumCulled = false; const c = new THREE.Color(); [...HUES, '#ffcf4a'].forEach((h, i) => this.gifts.setColorAt(i, c.set(h))); this.set = set; set.add(this.gifts);
    this.quietly = (e) => { if (e.detail?.paused) this.unplop(); }; document.querySelector('#stage')?.addEventListener('lesson-pause', this.quietly);
  }

  /**
   * Plop: a pebble falls into water. One soft tone that jumps up as the bubble closes, and a dull knock under
   * it. `n`: how many are in the pot already; the fuller it is, the higher it sounds, as in a real pot. It takes
   * the teacher's volume as the bells do (`volume`), stops when the lesson is paused, and there is never more than one.
   */
  plop(n, at) {
    this.unplop(); const loud = PLOP * this.volume(); if (loud < 0.004) return;
    try {
      const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const ear = this.el.sceneEl.audioListener, out = sound.createGain(), pan = sound.createPanner(), from = sound.currentTime + 0.005, tone = 330 * 2 ** (n / 11); out.gain.value = loud; pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      const drops = [[tone * 0.8, tone * 1.75, 0.075, 1, 0.2], [tone * 0.62, tone * 0.4, 0.05, 0.55, 0.09]].map(([a, b, rise, k, long]) => { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.setValueAtTime(a, from); o.frequency.exponentialRampToValueAtTime(b, from + rise); g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(k, from + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, from + long); o.connect(g); g.connect(out); o.start(from); o.stop(from + long + 0.02); return o; }); this.drop = { drops, out, pan };
    } catch { /* A device that cannot make the sound still shows the splash. */ }
  }
  unplop() { const d = this.drop; if (!d) return; for (const o of d.drops) try { o.stop(); } catch { /* it had ended */ } d.out.disconnect(); d.pan.disconnect(); this.drop = null; }
  hush() { this.unplop(); super.hush(); }

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 36), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff3dc' }),
      ...as('painted', { geometry: softBox(0.39, 0.136, 0.024, 0.011, 1), matrix: place(0, -r - 0.055, -0.006), color: '#c4622d' }), ...as('painted', { geometry: softBox(0.372, 0.118, 0.018, 0.008, 1), matrix: place(0, -r - 0.055, 0.004), color: '#fffaf0' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.008, 36).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), stuff = back.material.clone(); stuff.onBeforeCompile = back.material.onBeforeCompile; stuff.customProgramCacheKey = () => 'dopahar-card'; stuff.transparent = true; stuff.side = THREE.FrontSide; const board = quiet(new THREE.Mesh(back.geometry, stuff)), front = this.faceOn.clone(); front.transparent = true; board.renderOrder = 7.4;
      const face = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 40), front)), text = sheet(768, 240, 0.36, 0.1125, 9), glow = quiet(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = quiet(new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: '#9a8a78', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.055, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; face.renderOrder = 7.6; glow.renderOrder = 7.2; pale.renderOrder = 9; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; group.traverse((o) => { o.frustumCulled = false; }); this.root.add(group);
      const card = { i, group, board, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target({ i, over }) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: 0.38, height: 0.5, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (this.open(i)) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(i)); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  see(number, step, t, lang, hint = null) { this.hint = hint; super.see(number, { ...step, length: step.length * 1000 }, t, { yours: step.yours?.[lang] ?? step.yours?.en ?? 0 }, lang); }
  /** What it means to those who act: { won, missed } in seconds since then, or nothing while there is no question. */
  get felt() { return this.playing && this.last > this.yours - 1 ? { won: Math.max(-9, this.last - this.right), missed: Math.max(-9, this.last - this.wrong) } : null; }
  /** How far the shining pebble `n` is there: those of the questions before are; this one's comes with the spark. */
  given(n, t) { const own = this.order.indexOf(this.number), done = this.order.filter((s) => s < this.number).length; return n < done ? 1 : n === own ? after(t, this.right + FLY + FLIGHT - 0.06, 0.4) : 0; }

  /** `from`: who asks, { x, y }; `at`: where the bubble is; `gift`: the pebble he gives in the last step, { at, k } or nothing. */
  show(t, dt, { from, at, gift = null, clock = 0 }) {
    this.near = Boolean(this.el.sceneEl.renderer?.xr?.isPresenting) || Boolean(this.asIfWorn); this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours, o = this.set.position; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    const m = (this._m ??= new THREE.Matrix4()), q = (this._q ??= new THREE.Quaternion()), e = (this._e ??= new THREE.Euler()), p = (this._p ??= new THREE.Vector3()), z = (this._z ??= new THREE.Vector3()), one = (n, [x, y, d], k, turn = some(n, 91) * 6) => { this.gifts.setMatrixAt(n, m.compose(p.set(x, y, d), q.setFromEuler(e.set(0.1, turn, 0.05)), z.setScalar(Math.max(0.0001, k)))); if (k > 0.5) { const b = 0.5 + 0.5 * Math.sin(clock * 1.7 + n * 1.3); this.halo.add(x + o.x, y + o.y, d + o.z + 0.02, 0.3, 0.3, HUES[n % 5], 0.3 + 0.12 * b); this.fire.add(x + o.x + 0.018, y + o.y + 0.03, d + o.z + 0.05, 0.07 * b, 0.07 * b, '#ffffff', 0.85 * b * b, clock * 0.4 + n); } };
    let any = false; GIFTS.forEach((g, n) => { const k = this.given(n, t), s = t - W - FLY - FLIGHT, fresh = this.order[n] === this.number && s > 0 ? s : 9; any ||= k > 0; one(n, [g[0], g[1] + (fresh < 1 ? 0.1 * Math.abs(Math.sin(fresh * 9)) * Math.exp(-fresh * 5) : 0), g[2]], k * (fresh < 1 ? 1 + 0.4 * during(fresh, 0, 0.5, 0.2) : 1)); }); any ||= Boolean(gift); one(5, gift?.at ?? GIFTS[0], gift?.k ?? 0, 1); this.gifts.visible = any; this.gifts.instanceMatrix.needsUpdate = true;
    if (t > W) {
      const big = !this.won?.alone, i = this.step.game.right, [cx, cy, cz] = this.at(i); A.set(cx, cy + 0.03, cz + 0.06); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); }
      const g = GIFTS[this.order.indexOf(this.number)]; if (g) { B.set(g[0] + o.x, g[1] + o.y, g[2] + o.z); this.spark((t - W - FLY) / FLIGHT, A, B); this.burst(t - W - FLY - FLIGHT, B, 36, 0.45); }
    }
    this.fire.end(); this.halo.end();
  }
  /** A small fire with a tail, over him to the wall. */
  spark(k, from, to) {
    if (k <= 0 || k > 1.3) return; const mid = [mix(from.x, to.x, 0.4), Math.max(from.y, to.y) + 0.85, mix(from.z, to.z, 0.3)];
    for (let i = 12; i >= 0; i -= 1) { const q = k - i * 0.026; if (q <= 0 || q > 1) continue; const e = smooth(q) * 0.55 + q * 0.45, m = 1 - e, w = (a, b, c) => m * m * a + 2 * m * e * b + e * e * c, x = w(from.x, mid[0], to.x), y = w(from.y, mid[1], to.y), z = w(from.z, mid[2], to.z), far = mix(0.7, 1.1, e), fade = (1 - i / 13) ** 1.4, s = (i ? 0.11 * fade : 0.2) * far; this.halo.add(x, y, z, s * 1.5, s * 1.5, i ? '#ffb27a' : '#ffa92a', i ? 0.6 * fade : 0.95); this.fire.add(x, y, z + 0.02, s, s, i ? '#ffd46a' : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i); }
  }
  /** What is asked grows like the cards, from half its size in a soft light. */
  talk(t, from, answers, at) { super.talk(t, from, answers, at); const { mesh } = this.bubble, line = this.line(t); if (!mesh.visible || !line) return; const s = grown(t, line.from, 0.42) * (at.size ?? 1); mesh.scale.setScalar(s); mesh.position.set(at.x, at.y + (BOX / 2 - 0.12) * s, at.z); mesh.material.opacity = after(t, line.from, 0.24) * (1 - after(t, line.to - 0.25, 0.22)); }
  /**
   * The hint of steps 7 and 8 stands left of the pot, where a small window has little room: it is always set in two short
   * rows, and broken where the sentence itself takes a breath. (Its two halves are held together by hard spaces, and the
   * letters are made just so big that both do not fit into one row.)
   */
  drawBubble(text, tail, at) {
    const two = this.playing ? null : text.match(/^(.+?[!,।.])\s+(.+)$/); if (!two) return super.drawBubble(text, tail, at); const { c, canvas } = this.bubble, halves = two.slice(1).map((half) => half.replaceAll(' ', '\u00a0')).join(' ');
    let px = 122; while (px < 190 && fit(c, halves, this.lang, canvas.width - 150, canvas.height, px, 4)?.lines.length === 1) px *= 1.05; super.drawBubble(halves, tail, { ...at, px });
  }
  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, { game } = this; if (!this.playing) return game?.hint && this.hint ? { text: game.hint, ...this.hint } : null;
    if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 2.8 ? { text: game.wrong, from: X + 0.1, to: X + 2.8 } : { text: game.ask, from: t >= X ? X + 2.8 : E + 0.15, to: Infinity };
  }
  /** Where card `i` stands. `aside`: how far the row is moved on a wide low screen. */
  at(i) { return this.near ? [LOW.side + (i - 1) * LOW.x, LOW.y, LOW.z + 0.07 * Math.abs(i - 1)] : [CARD.side - (this.aside ?? 0) + (i - 1) * CARD.x, CARD.y, CARD.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i] ?? 0, own = this.near ? LOW.size : CARD.size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t ? after(t, from, 0.32) : 0, sink = after(t, miss, 0.4), gone = after(t, miss + 0.75, 0.5), leave = mine ? after(t, W + 1.3, 0.4) : Math.max(gone, after(t, W, 0.34)), big = mine ? during(t, W, W + 1.6, 0.2) : 0, there = up * (1 - leave), size = grown(t, from, 0.5) * (1 + (mine ? (this.near ? 0.02 : 0.12) : -0.06) * leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = there > 0.01; const [cx, cy, cz] = this.at(i), y = cy + own * (-0.1 * (1 - up) - 0.04 * sink + 0.03 * big), z = cz - 0.05 * sink + 0.03 * big;
    group.position.set(this.near ? cx * (1 - 0.16 * (mine ? Math.max(big, after(t, W, 0.2)) : 0)) : cx, y, z); const lean = this.near ? LOW.lean : CARD.lean, turn = this.near ? -0.22 * (i - 1) : 0; group.rotation.set(lean, turn, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, own * size * (1 - 0.1 * sink) * (1 + 0.06 * card.warm + (this.near ? 0.04 : 0.1) * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.045 * own, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(own); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * there; pale.visible = sink > 0.01; pale.material.opacity = 0.5 * sink * there; card.board.material.opacity = face.material.opacity = there; if (shine > 0.02) this.halo.add(cx, y, z - 0.05, 0.85 * own, 0.85 * own, '#ffb02e', 0.6 * shine * there);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink) * there; const word = this.game.names[f], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 20, s, 1), least = Math.min(...game.cards.map((n) => (one(this.game.names[n], 186)?.step ?? 186) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }
  remove() { document.querySelector('#stage')?.removeEventListener('lesson-pause', this.quietly); super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
