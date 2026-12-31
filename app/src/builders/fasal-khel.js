/**
 * The game of "The Little Red Hen": "Fill the jug with golden ears".
 *
 * After five of the steps she asks one small thing, and three round cards rise in one row with a
 * picture and a word, so a child who cannot read can play. From the right one a golden ear flies to
 * the clay jug by the pump and stays there: five questions, five ears. Nobody has to play: the right
 * card lights by itself.
 *
 * It is the game of the magic words (jadukhel.js: what is remembered, how a card is chosen, the
 * bubble, sparkles, bells) with cards as in the pond's (jalrani-khel.js). The pictures are on one
 * sheet, textures/fasal_cards.jpg, taken by tools/build/fasal-cards.js; every sentence and when it is
 * the child's turn come from GAME in tools/build/storyhen.js.
 *
 * Registers nothing.
 */
import { fit, Khel, letters, sheet, write } from './jadukhel.js';
import { as, finished as made, softBox, turned } from './finish-kit.js';
import { place } from './terrain.js';
import { TAU, after, arc, clamp01, during, land, mix, pipe, quiet, smooth } from './fasal-stuff.js';

/** From half its size to all of it, a little over and back. */
const grown = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return 0.5 + 0.5 * (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2); };
const still = (m) => { m.userData.castShadow = false; m.userData.receiveShadow = false; return m; };

/** The row of cards: how far apart and away, how big; in a headset (WORN) further off and larger, in the calm sky too, so that all three are whole in the round lens for a tall and for a small child. */
const CARD = { x: 0.31, y: 1.687, z: -0.86, r: 0.165, size: 0.72, lean: 0.06 }, WORN = { side: -0.03, x: 0.58, y: 1.83, z: -1.3, size: 1.15, lean: 0.24 }, RISE = 0.7, INK = '#5b2a12', COLS = 6, ROWS = 3;
/** Where the middle card stands, step by step: in the sky under the question, so that nobody is hidden by a card. */
const ROW = { grains: 0.205, water: 0.04, grind: 0.135, share: -0.08, moral: 0.3 };
/** From the card to the jug: when the ear leaves, and how long it flies. */
const FLY = 0.5, FLIGHT = 1.25;
/** The jug by the pump, and how each ear stands in it: to the side, turned, how high. */
export const JUG = [0.25, -4.75];
const STAND = [[0.0, 0.05, 1.05], [-0.42, 0.6, 0.96], [0.42, -0.5, 0.98], [-0.2, -1.2, 0.86], [0.22, 1.3, 0.9]];
const A = new THREE.Vector3(), B = new THREE.Vector3();

/** One great golden ear on its stalk, its foot at 0. */
function ear() {
  const parts = [{ geometry: pipe([[0, 0, 0, 0.011], [0.006, 0.3, 0, 0.0095], [0, 0.56, 0, 0.008]], 4), matrix: null, color: '#d8a63e', kind: 'cloth' }];
  for (let i = 0; i < 26; i += 1) { const row = Math.floor(i / 2), k = row / 12, side = i % 2 ? 1 : -1, w = Math.sin(Math.PI * mix(0.22, 0.86, k)), turn = row % 2 ? 0.75 : -0.75; parts.push({ geometry: new THREE.SphereGeometry(1, 4, 3), matrix: new THREE.Matrix4().makeRotationY(turn).multiply(place(side * 0.046 * w, 0.5 + 0.42 * k, 0, { rz: -side * 0.42, sx: 0.031, sy: 0.052, sz: 0.033 })), color: i % 3 ? '#e9b43c' : '#f3cb62', kind: 'satin', shade: [0.82, 1.1] }); if (row % 2 === 0) parts.push({ geometry: pipe([[0, 0, 0, 0.004], [side * 0.03, 0.1, 0, 0.003], [side * 0.07, 0.2, 0, 0.0014]], 3), matrix: new THREE.Matrix4().makeRotationY(turn).multiply(place(side * 0.06 * w, 0.54 + 0.42 * k, 0)), color: '#f0cf74', kind: 'cloth' }); }
  return made(parts);
}
/** A tall clay jug, with a painted band. */
function jug() {
  const dots = []; for (let i = 0; i < 14; i += 1) { const a = i * TAU / 14; dots.push({ geometry: new THREE.SphereGeometry(0.014, 5, 3), matrix: place(Math.cos(a) * 0.181, 0.255, Math.sin(a) * 0.181), color: '#fff3dc', kind: 'painted' }); }
  return quiet(made([{ geometry: turned([[0.104, 0.45], [0.118, 0.462], [0.128, 0.452], [0.098, 0.41], [0.09, 0.375], [0.13, 0.33], [0.178, 0.26], [0.19, 0.2], [0.168, 0.1], [0.115, 0.012], [0.0, 0.0]], { across: 20, rows: 14 }), matrix: null, color: '#b4582b', kind: 'clay', shade: [0.72, 1.1] }, { geometry: new THREE.TorusGeometry(0.187, 0.007, 3, 22).rotateX(Math.PI / 2), matrix: place(0, 0.215, 0), color: '#fff3dc', kind: 'painted' }, { geometry: new THREE.TorusGeometry(0.165, 0.007, 3, 22).rotateX(Math.PI / 2), matrix: place(0, 0.29, 0), color: '#fff3dc', kind: 'painted' }, { geometry: new THREE.CircleGeometry(0.1, 16).rotateX(-Math.PI / 2), matrix: place(0, 0.4, 0), color: '#3a1c0e', kind: 'clay' }, ...dots]), true, true);
}

export class HenKhel extends Khel {
  /** `set`: the yard, where the jug stands; `plan`: the steps. */
  constructor({ el, root, set, plan }) {
    super({ el, root, lanterns: [], size: { tall: 0.1, wide: 0.1 } }); this.paper.visible = false; this.set = set; this.o = new THREE.Object3D();
    this.steps = plan.steps; this.asked = plan.steps.map((s, i) => (s.game ? i : -1)).filter((i) => i >= 0); const map = this.map = new THREE.TextureLoader().load('assets/textures/fasal_cards.jpg'); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; this.faceOn = new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false });
    const e = ear(); this.ears = quiet(new THREE.InstancedMesh(e.geometry, e.material, 5), true); this.ears.frustumCulled = false; this.jug = jug(); this.jug.position.set(JUG[0], land(...JUG) - 0.01, JUG[1]); this.jug.scale.setScalar(1.15); set.add(this.ears, this.jug);
    // What is said in each language, as the base class wants it.
    this.said = plan.steps.map((s) => { const g = s.game; return g && Object.fromEntries(Object.keys(g.ask).map((lang) => [lang, { ask: g.ask[lang], yes: g.yes[lang], wrong: g.wrong[lang], names: g.cards.map((c) => c.name[lang]) }])); });
  }

  build() {
    const r = CARD.r, back = made([
      ...as('plain', { geometry: new THREE.CylinderGeometry(r + 0.013, r + 0.013, 0.02, 30), matrix: place(0, 0, -0.012, { rx: Math.PI / 2 }), color: '#fff6e0' }),
      ...as('painted', { geometry: softBox(0.405, 0.134, 0.024, 0.011, 1), matrix: place(0, -r - 0.05, -0.006), color: '#c4552a' }), ...as('painted', { geometry: softBox(0.385, 0.114, 0.018, 0.008, 1), matrix: place(0, -r - 0.05, 0.004), color: '#fffaf0' }),
    ]), rim = new THREE.CylinderGeometry(r + 0.032, r + 0.032, 0.008, 30).rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), stuff = back.material.clone(); stuff.onBeforeCompile = back.material.onBeforeCompile; stuff.customProgramCacheKey = () => 'fasal-card'; stuff.transparent = true; stuff.side = THREE.FrontSide; const board = still(new THREE.Mesh(back.geometry, stuff)), front = this.faceOn.clone(); front.transparent = true; board.renderOrder = 7.4;
      const face = still(new THREE.Mesh(new THREE.CircleGeometry(r, 36), front)), text = sheet(768, 224, 0.375, 0.1094, 9), glow = still(new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true }))), pale = still(new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: '#9a8f84', transparent: true, opacity: 0, fog: false })));
      face.userData.uv = face.geometry.getAttribute('uv').clone(); text.mesh.position.set(0, -r - 0.05, 0.0145); glow.position.z = -0.028; pale.position.z = 0.003; face.renderOrder = 7.6; glow.renderOrder = 7.2; pale.renderOrder = 9; group.add(board, face, text.mesh, glow, pale); group.visible = false; group.rotation.order = 'YXZ'; group.traverse((o) => { o.frustumCulled = false; }); this.root.add(group);
      const card = { i, group, board, face, text, glow, pale, hands: [], warm: 0, over: new Set(), says: '', of: -1 }; card.hit = this.target(card); this.cards.push(card);
    }
  }
  /** A plain box nobody sees that the ray meets, there only while its card can be chosen. */
  target(card) {
    const { i, over } = card, box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: 0.41, height: 0.48, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = i;
    const only = () => { const mesh = box.getObject3D('mesh'); if (!mesh || mesh.userData.only) return; const raycast = mesh.raycast; mesh.raycast = (ray, hits) => { if (this.open(i)) raycast.call(mesh, ray, hits); }; mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(i)); box.addEventListener('mouseenter', (e) => over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }

  /** What is remembered: `t` seconds of step `number` (from 1). */
  see(number, t, lang) { const s = this.steps[number - 1]; super.see(number, { ...s, length: s.length * 1000, game: s.game && { ...this.said[number - 1], right: s.game.right, cards: s.game.cards } }, t, { yours: s.game?.yours?.[lang] ?? s.game?.yours?.en ?? 0 }, lang); this.game = this.said[number - 1]?.[lang] ?? this.said[number - 1]?.en; }
  /** She is glad about the answer: 0 to 1. */
  get cheer() { const q = this.last - this.right; return this.playing && q > 0 ? q : -1; }

  /* ---- each frame ---- */

  /** `from`: her head in the room; `at`: where the bubble is; `near`: a headset; `rustle`: [nth, seconds] of the last touch at the jug. */
  show(t, dt, { from, at, near = false, clock = 0, rustle = null }) {
    this.near = near; this.fire.begin(); this.halo.begin(); const W = this.right, own = this.playing && t > this.yours; if (this.playing && !this.cards.length) this.build(); this.cards.forEach((card) => this.card(card, own ? t : 0, dt)); this.talk(t, from, from, at);
    if (own && t > W) { const i = this.step.game.right, [cx, cy, cz] = this.at(i), big = !this.won?.alone; A.set(cx, cy + 0.03, cz + 0.06); this.burst(t - W - 0.05, A, big ? 56 : 40, 0.5 * (near ? 1 : 0.7)); if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(A, big); } }
    { /* touched, the jug rocks on its foot, the second time to the other side; it does so before the first ear stands in it too */ const q = rustle ? rustle[1] : 9, k = during(q, 0, 1.0, 0.12) * Math.exp(-q * 1.6); this.jug.rotation.set(0, 0, 0.13 * k * Math.sin(q * 13) * (rustle?.[0] ? -1 : 1)); }
    // The ears: those of the steps before stand in the jug; this step's flies there from its card.
    const { o, ears } = this, s = this.set.position, y0 = land(...JUG), n0 = this.number - 1; let any = 0; STAND.forEach(([lean, turn, high], g) => {
      const at = this.asked[g] ?? Infinity, k = at < n0 ? 1 : at > n0 || !own ? 0 : clamp01((t - W - FLY) / FLIGHT), shake = rustle ? 0.16 * Math.sin(rustle[1] * 14 + g) * during(rustle[1], 0, 1.1, 0.2) : 0; o.scale.setScalar(0.0001); o.position.set(JUG[0], y0, JUG[1]); o.rotation.set(0, 0, 0);
      if (k > 0) { any = g + 1; const e = smooth(k), l = lean + shake + 0.02 * Math.sin(clock * 1.6 + g), x = JUG[0] - 0.05 * lean, y = y0 + 0.14 + 0.1 * (high - 0.9), z = JUG[1] + 0.03 * Math.cos(g * 2.1); if (k >= 1) { o.position.set(x, y, z); o.scale.setScalar(high); } else { const [cx, cy, cz] = this.at(this.step.game.right), c = B.set(cx - s.x, cy - s.y - 0.09, cz - s.z + 0.05); o.position.set(mix(c.x, x, e), mix(c.y, y, e) + 0.75 * arc(k) + 0.0 * e, mix(c.z, z, k ** 1.4)); o.scale.setScalar(mix(0.13, high, k ** 1.2)); } o.rotation.set(k < 1 ? 0.5 * arc(k) : 0, turn + (1 - e) * 5, -l * e, 'ZXY');
        const top = [o.position.x + s.x, o.position.y + s.y + 0.75 * o.scale.y, o.position.z + s.z]; if (k < 1) { this.halo.add(...top, 1.0 * o.scale.y, 1.0 * o.scale.y, '#ffb938', 0.75); for (let q = 1; q < 9; q += 1) { const b = clamp01(k - q * 0.03), m = smooth(b); if (b > 0) this.fire.add(mix(this.at(this.step.game.right)[0], x + s.x, m), mix(this.at(this.step.game.right)[1], y + s.y + 0.6, m) + 0.75 * arc(b), mix(CARD.z, z + s.z, b ** 1.4), 0.1 * mix(0.5, 1.7, b), 0.1 * mix(0.5, 1.7, b), q % 2 ? '#ffd76a' : '#fff0b8', 0.7 * (1 - q / 9), clock * 4 + q); } } else if (at === n0) { const q = t - W - FLY - FLIGHT; this.burst(q, B.set(...top), 30, 0.6); this.halo.add(...top, 1.3, 1.3, '#ffc040', 0.55 * during(q, -0.1, 1.8, 0.4)); } if (rustle && k >= 1) this.halo.add(...top, 0.9, 0.9, '#ffc040', 0.5 * during(rustle[1], 0, 1.3, 0.35)); }
      o.updateMatrix(); ears.setMatrixAt(g, o.matrix); }); ears.visible = any > 0; ears.count = Math.max(1, any); ears.instanceMatrix.needsUpdate = true; this.fire.end(); this.halo.end();
  }
  /** What is asked grows like the cards, from half its size in a soft light. */
  talk(t, from, answers, at) {
    super.talk(t, from, answers, at); const { mesh } = this.bubble, line = this.line(t); if (!mesh.visible || !line) return; const up = (mesh.position.y - at.y) / mesh.scale.x, s = grown(t, line.from, 0.42) * (at.size ?? 1); mesh.scale.setScalar(s); mesh.position.set(at.x, at.y + up * s, mesh.position.z); mesh.material.transparent = true; mesh.material.opacity = after(t, line.from, 0.24) * (1 - after(t, line.to - 0.2, 0.18));
  }
  /** Where the question is: over the cards, in one row; in a headset in two short rows. */
  get plate() { return this.near ? { x: -0.03, y: 2.4, z: -1.6, size: 0.7 } : { x: 1.592 * (ROW[this.step?.act] ?? 0) - 0.125, y: 2.17, z: -1.5, size: 1.12, most: 1 }; }
  /** Where card `i` stands. */
  at(i) { const side = ROW[this.step.act] ?? 0; return this.near ? [WORN.side + (i - 1) * WORN.x, WORN.y, WORN.z + 0.05 * Math.abs(i - 1)] : [side + (i - 1) * CARD.x, CARD.y, CARD.z]; }

  card(card, t, dt) {
    const { i, group, glow, pale, face, text } = card, E = this.yours, W = this.right, game = this.step.game, mine = i === game?.right, f = game?.cards?.[i]?.of ?? 0, own = this.near ? WORN.size : CARD.size;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, from = E + RISE + i * 0.13, up = t ? after(t, from, 0.32) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.15, 0.4) : after(t, W, 0.34), big = mine ? during(t, W, W + 1.5, 0.2) : 0, there = up * (1 - leave), size = grown(t, from, 0.5) * (1 + (mine ? 0.12 : -0.06) * leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9); group.visible = there > 0.01;
    const [cx, cy, cz] = this.at(i), y = cy + own * (-0.1 * (1 - up) - 0.055 * sink + 0.03 * big), z = cz - 0.07 * sink + 0.03 * big;
    group.position.set(cx, y, z); const lean = this.near ? WORN.lean : CARD.lean, turn = this.near ? -0.22 * (i - 1) : 0; group.rotation.set(lean, turn, sink > 0 ? 0.05 * Math.sin((t - miss) * 9) * Math.exp(-(t - miss) * 2) : 0); group.scale.setScalar(Math.max(0.001, own * size * (1 - 0.13 * sink) * (1 + 0.06 * card.warm + 0.1 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.set(cx, y - 0.045 * own, z); card.hit.object3D.rotation.order = 'YXZ'; card.hit.object3D.rotation.set(lean, turn, 0); card.hit.object3D.scale.setScalar(own); }
    if (!group.visible) return; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * there; pale.visible = sink > 0.01; pale.material.opacity = 0.6 * sink * there; card.board.material.opacity = face.material.opacity = there; if (shine > 0.02) this.halo.add(cx, y, z - 0.05, 0.85 * own, 0.85 * own, '#ffb02e', 0.6 * shine * there);
    if (card.of !== f) { card.of = f; const uv = face.geometry.getAttribute('uv'), was = face.userData.uv; for (let k = 0; k < uv.count; k += 1) uv.setXY(k, ((f % COLS) + was.getX(k)) / COLS, (ROWS - 1 - Math.floor(f / COLS) + was.getY(k)) / ROWS); uv.needsUpdate = true; }
    text.mesh.material.opacity = mix(1, 0.4, sink) * there; const word = this.game.names[i], says = `${this.lang}|${word}`, ink = letters(this.lang);
    if (card.says !== says && (!ink || ink.ready)) { const { c, canvas, map } = text, one = (w, s) => fit(c, w, this.lang, canvas.width - 40, canvas.height - 10, s, 1), least = Math.min(...this.game.names.map((q) => (one(q, 178)?.step ?? 178) / (ink ? 1.34 : 1.16))), set = one(word, least * 1.001); c.clearRect(0, 0, canvas.width, canvas.height); if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK); map.needsUpdate = true; card.says = says; }
  }

  /** Which line is up at second `t`. */
  line(t) {
    const E = this.yours, W = this.right, game = this.game; if (!game || !this.playing) return null;
    if (t >= W) return { text: game.yes, from: W + 0.12, to: this.long - 0.15 }; const X = this.wrong; return t >= X && t < X + 2.4 ? { text: game.wrong, from: X + 0.1, to: X + 2.4 } : { text: game.ask, from: t >= X ? X + 2.4 : E + 0.15, to: Infinity };
  }

  remove() { super.remove(); this.faceOn.dispose(); this.map.dispose(); }
}
