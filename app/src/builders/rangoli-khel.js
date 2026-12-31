/**
 * The game of "Patterns" (rangoli.js): after the line the row gives its last thing back and asks once more, and the child lays it.
 * The cards are the things themselves; they lie ready on the low step. The right one hops into the empty hollow and the row
 * answers with a wave of light; one that does not fit hops up, looks, shakes softly and goes back. Nobody has to play: the
 * right one goes by itself before the step ends.
 *
 * One thing is remembered: what was chosen in this step, and at which second; it is forgotten when the step changes or begins
 * again. Every sentence comes from tools/build/patterns.js. The letters are set as in the magic words (jadukhel.js). Registers nothing.
 */
import { fit, letters, plate, sheet, write } from './jadukhel.js';
import { SHELF } from './rangoli-chauki.js';
import { KINDS, bounce, card, hop, pressed, rest, spun } from './rangoli-katar.js';
import { TAU, V, after, clamp01, mix, pop, smooth } from './rangoli-stuff.js';

/** How long before the end of a step the right one goes by itself; how long after the turn began the first can be chosen; the flight; how large the things are on the low step. */
export const ALONE = 3.5, OPEN = 1.35, FLIGHT = 0.62, SMALLER = 0.6;
/** How much sooner in the last step, where the whole courtyard answers when the garland is done. */
const ENCORE = 3.4;
const ACROSS = { 2: [-0.355, 0.355], 3: [-0.71, 0, 0.71], pile: [-0.73, -0.02, 0.69] }, BUBBLE = 0.8667;
export class RangoliKhel {
  constructor({ el, root }) {
    this.el = el; this.root = root; this.picks = []; this.number = 0; this.last = 0; this.slots = []; this.cards = []; this.bubble = sheet(1536, 832, 1.6, BUBBLE, 9); this.bubble.mesh.visible = false; this.bubble.says = ''; root.add(this.bubble.mesh);
    for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(); root.add(group); const c = { i, group, warm: 0, over: new Set() }; /* how large the thing is, for whoever measures a card; on no layer, so never drawn */ c.box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); c.box.layers.disableAll(); group.add(c.box); c.hit = this.box(c); this.slots.push(c); } for (const l of ['hi', 'or']) letters(l);
  }
  /** What a ray meets: a ball nobody sees round each thing; not there while it cannot be chosen. */
  box(c) {
    const e = document.createElement('a-entity'); e.setAttribute('geometry', { primitive: 'sphere', radius: 0.17, segmentsWidth: 10, segmentsHeight: 6 }); e.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); e.classList.add('clickable'); e.dataset.card = c.i; const only = () => { const m = e.getObject3D('mesh'); if (!m || m.userData.only) return; const cast = m.raycast; m.raycast = (ray, hits) => { if (this.open(c.i)) cast.call(m, ray, hits); }; m.userData.only = true; m.castShadow = m.receiveShadow = false; m.visible = false; };
    e.addEventListener('object3dset', only); e.addEventListener('loaded', only); e.addEventListener('click', () => this.choose(c.i)); e.addEventListener('mouseenter', (v) => c.over.add(v.detail?.cursorEl ?? 0)); e.addEventListener('mouseleave', (v) => c.over.delete(v.detail?.cursorEl ?? 0)); this.el.appendChild(e); return e;
  }
  see(number, step, t, yours, lang) {
    if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.slots.forEach((c) => c.over.clear()); } this.playing = Boolean(step.ask); const row = step.row ?? [], open = step.ask?.open ?? 1; Object.assign(this, { number, last: t, yours, lang, long: step.length, kinds: step.ask?.cards ?? [], says: step.ask?.say[lang] ?? step.ask?.say.en, goals: Array.from({ length: open }, (_, q) => ({ n: row.length - open + q, kind: row[row.length - open + q] })) }); this.cards = this.playing ? this.slots.slice(0, this.kinds.length) : []; /* the card that fits now, for whoever tests this */ this.step = { game: { right: this.playing ? Math.max(0, this.fits(Math.min(this.rights.length, open - 1))) : null } };
    /* nobody has to play: what is still missing goes by itself */ for (let q = 0; this.playing && q < this.goals.length; q += 1) { const at = this.long - ALONE - (this.goals.length > 1 ? ENCORE : 0) + 1.15 * q; if (t >= at && this.rights.length <= q) this.picks.push({ i: this.fits(q), at, right: true, goal: q, alone: true }); }
  }
  get rights() { return this.picks.filter((p) => p.right); }
  /** The first thing on the low step that belongs in the `q`-th open place and still lies there. */
  fits(q) { return this.kinds.findIndex((k, i) => k === this.goals[q].kind && !this.picks.some((p) => p.right && p.i === i)); }
  get won() { return this.rights.length >= this.goals.length ? this.rights.at(-1) : null; }
  /** The second of the last right choice, of the last wrong one, and when everything lies in its hollow; Infinity while it is not so. */
  get right() { return (this.playing && this.won?.at) || Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  get laid() { return this.right + FLIGHT; }
  /** When the `q`-th open place was filled. */
  filled(q) { return (this.rights[q]?.at ?? Infinity) + FLIGHT; }
  open(i) { const t = this.last; return this.playing && i < this.kinds.length && !this.won && t > this.yours + OPEN && t < this.long - ALONE - (this.goals.length > 1 ? ENCORE : 0) && !this.picks.some((p) => p.i === i && (p.right || p.goal === this.rights.length)) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.2; }
  choose(i) { if (!this.open(i)) return; const goal = this.rights.length; this.picks.push({ i, at: this.last, goal, right: this.kinds[i] === this.goals[goal].kind }); }
  /** Between the things of the row above, so that they hide nothing of it. */
  across(kind) { const X = KINDS[kind]?.pile ? ACROSS.pile : ACROSS[this.kinds.length] ?? ACROSS[2]; return this.far ? X.map((x) => x * 0.92) : X; }
  /** Where card `i` lies on the low step. `far`: with a headset on one stands farther off, so they are larger. */
  slot(i, kind) { const x = this.across(kind)[i] ?? 0; return card(kind, x, this.sized(kind), 99, i).at; }
  sized(kind) { const K = KINDS[kind]; return SMALLER * (this.far ? 1.36 : 1) * (K.shape === 'pot' ? 0.66 : K.pile ? 0.56 : K.grow ? 0.86 : 1); }
  /**
   * Where the things of the low step are at second `t`: { kind, at, turn, size, press, glow, i }. In a row that was answered by the voice the right one
   * comes down from its place; `cups` are the cups in which flowers stand here. Once it is laid, a thing belongs to the row again.
   */
  things(t, dt) {
    const out = []; this.slots.forEach((c) => { c.group.visible = false; }); this.cups = []; if (!this.playing) return out; const E = this.yours, W = this.right, X = this.across(this.kinds[0]), answered = this.goals.length === 1 ? this.fits(0) >= 0 ? this.fits(0) : this.rights[0]?.i : -1;
    this.kinds.forEach((kind, i) => {
      const c = this.slots[i], K = KINDS[kind], size = this.sized(kind), x = X[i], still = card(kind, x, size, 99, i), pick = this.picks.find((p) => p.i === i && p.right), miss = this.picks.filter((p) => p.i === i && !p.right).at(-1), away = t > W ? clamp01((t - W - 0.35 - 0.08 * i) / 0.75) : 0; c.warm += ((c.over.size && this.open(i) ? 1 : 0) - c.warm) * Math.min(1, dt * 9); let p = null; const free = (o) => (K.ball ? { ...o, turn: spun(o.far ?? -1.2, this.goals[0].n) } : o);
      if (i === answered) { if (t < E) return; const u = t - E, D = K.thief ? 0.95 : 0.72, hollow = rest(kind, this.goals[0].n); if (u < D) { const k = u / D; p = free({ ...still, at: this.carried ?? hop(hollow, still.at, k, K.pile ? 0.02 : 0.13), size: K.size * mix(1, size, smooth(K.pile ? k * 2 : k)), turn: K.ride ? [0, 0, 0] : [K.bead ? 0.95 : 0, 0.3 * k, 0], roll: 0, far: -1.2 * smooth(k) }); } else p = free({ ...still, at: [still.at[0], still.at[1] + bounce(u - D, 0.03), still.at[2]], press: pressed(u - D), turn: K.ride ? [0, 0, 0] : [K.bead ? 0.95 : 0, 0.3, 0], roll: 0 }); }
      else { /* nothing rolls through the one that has come down from the row: what lies to its left comes from the left */ const left = answered > i, wait = left ? answered - 1 - i : i; p = card(kind, x, size, t - E - 0.25 - 0.14 * wait, i, pick ? 0 : away, left ? -1 : 1); if (!p) return; const u = miss ? t - miss.at : 9; if (u > 0 && u < 2.0) { const hollow = rest(kind, this.goals[miss.goal].n), next = this.picks.find((q) => q.right && q.goal === miss.goal)?.at ?? Infinity, over = [hollow[0], hollow[1] + 0.12, hollow[2] + 0.05], off = Math.min(1.35, Math.max(0.5, next - miss.at)), go = clamp01(u / 0.5), back = clamp01((u - off) / 0.4), s = u > 0.5 && u < off ? 0.045 * Math.sin((u - 0.5) * TAU * 2.4) * Math.sin(((u - 0.5) / 0.85) * Math.PI) : 0; p = { ...p, at: back > 0 ? hop(over, p.at, back, 0.08) : go < 1 ? hop(p.at, over, go, 0.1) : [over[0] + s, over[1], over[2]] }; if (!K.ball) p.turn = [p.turn[0], p.turn[1], s * 4]; } }
      if (K.grow) { const come = t - E - (i === answered ? 0 : 0.25 + 0.14 * i), q = smooth(come / 0.4) * (1 - away); if (q > 0.02) this.cups.push({ at: i === answered || pick ? [still.at[0], SHELF.y + 0.001, still.at[2]] : [p.at[0], p.at[1] - K.lift * size - 0.003, p.at[2]], size: size * q }); }
      if (pick && t >= pick.at) { const k = (t - pick.at) / FLIGHT, hollow = rest(kind, this.goals[pick.goal].n), from = still; if (k >= 1) return; /* a tower goes along low and grows when it is there */ const q = K.pile ? smooth((k - 0.6) / 0.4) : smooth(k), go = hop([p.at[0], p.at[1], p.at[2]], hollow, k, K.pile ? 0.05 : K.bead ? 0.08 : 0.22); if (K.pile) go[0] = mix(p.at[0], hollow[0], smooth(k * 1.35)); p = free({ ...p, at: go, size: K.size * mix(size, 1, q), press: 0, turn: K.ride ? [0, 0, 0] : [K.bead ? 0.95 : 0, (from.turn?.[1] ?? 0) * (1 - k), 0], roll: 0, far: -1.2 * (1 - smooth(k)) }); }
      const w = c.warm, breath = this.open(i) ? 0.10 + 0.06 * Math.sin(t * 2.6 + i) : 0; p.at = [p.at[0], p.at[1] + 0.022 * smooth(w), p.at[2]]; p.size *= 1 + 0.05 * smooth(w); p.glow = Math.max(breath, 0.42 * w); p.kind = kind; p.i = i; const tall = K.tall * size, mid = V(p.at[0], p.at[1] + (K.round ? 0 : tall / 2), p.at[2]); /* only what lies still is a card */ c.group.visible = !pick && Math.hypot(p.at[0] - still.at[0], p.at[2] - still.at[2]) < 0.03; c.group.position.copy(this.set.localToWorld(mid)); c.group.rotation.y = this.set.rotation.y; c.hit.object3D.position.copy(c.group.position); c.hit.object3D.rotation.y = this.set.rotation.y; c.box.scale.set(Math.max(0.12, K.wide * size), Math.max(0.12, tall), 0.12); out.push(p);
    }); return out;
  }
  /** What the bubble says. */
  line(t) { if (!this.playing) return null; const E = this.yours, W = this.right, X = this.wrong; if (t >= W) return { text: this.says[1], from: this.laid + 0.1, to: this.goals.length > 1 ? this.laid + 1.55 : this.long - 1.35, answer: true }; if (t >= X + 0.4) return { text: this.says[2], from: X + 0.4, to: Infinity }; return { text: this.says[0], from: E + 0.2, to: Infinity }; }
  /** `at`: the middle of its plate [x, y, z, size]; `who`: whose mouth it comes from (room). */
  talk(t, at, who) { const l = this.line(t), { mesh } = this.bubble, face = letters(this.lang); mesh.visible = false; if (!l || (face && !face.ready)) return; const k = pop(t, l.from, 0.38) * (1 - after(t, l.to - 0.16, 0.16)); if (k <= 0.01) return; const tail = Math.max(-0.55, Math.min(0.55, (who.x - at[0]) / at[3])), says = `${this.lang}|${l.text}|${Math.round(tail * 12)}`; if (this.bubble.says !== says) { this.bubble.says = says; this.draw(l.text, tail); } mesh.visible = true; mesh.scale.setScalar(k * at[3]); mesh.position.set(at[0], at[1], at[2]); }
  draw(text, tail) {
    const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, per = W / 1.6, foot = 0.12 * per, pad = 44; c.clearRect(0, 0, W, H); let set = fit(c, text, this.lang, W - 170, H - foot - pad * 1.5 - 24, 150, 1); if (!set || set.size < 112) set = fit(c, text, this.lang, W - 170, H - foot - pad * 1.5 - 24, 128, 2) ?? set; if (!set) return; const w = Math.max(520, set.wide + pad * 2.8), h = set.step * set.lines.length + pad * 1.5, x = (W - w) / 2, /* its upper edge is always at one height, clear of the word above it */ y = 250, side = Math.sign(tail || 1), ty = y + h * 0.62, tx = side > 0 ? x + w - 14 : x + 14, tip = Math.min(W - 8, Math.max(8, tx + side * 74)); c.lineWidth = 14; c.strokeStyle = '#e79a2b'; c.fillStyle = '#fffaf0'; c.lineJoin = 'round'; const wedge = () => { c.beginPath(); c.moveTo(tx, ty - 40); c.lineTo(tip, ty + 34); c.lineTo(tx, ty + 40); c.closePath(); }; wedge(); c.stroke(); plate(c, x, y, w, h, 60); c.stroke(); c.fill(); wedge(); c.fill(); write(c, set, W / 2, y + h / 2, '#3b2413'); map.needsUpdate = true;
  }
  remove() { for (const c of this.slots) c.hit.remove(); this.bubble.map.dispose(); }
}
