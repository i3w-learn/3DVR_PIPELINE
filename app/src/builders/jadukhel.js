/**
 * The game of the magic words lesson: cards, speech bubbles, sparkles, lanterns.
 *
 * After each scene it is the child's turn. The person of the scene asks in a
 * speech bubble, three cards rise in front of the child, and the right magic
 * word sends a glowing orb to that step's lantern on the Wishing Tree. A card
 * is chosen the way everything in this app is: looked at for a moment, pointed
 * at with the ray, or tapped (`.clickable`). If nobody chooses, the right card
 * lights by itself, so a class never waits and the lantern is always lit.
 *
 * ONE thing is remembered: which cards were chosen in this step, and at which
 * second. It is forgotten when the step changes or begins again. All the rest
 * is a sum of the second of the step and those choices, so a pause holds the
 * game still and a step gone back to starts again. Each device plays for
 * itself; nothing is sent.
 *
 * Every sentence comes from the table GAME in tools/build/magicwords.js. They
 * are written, never spoken. Letters are drawn on a canvas in plain colour, so
 * that the browser shapes Hindi, Marathi and Odia; every glow is made as
 * numbers (finish-kit.js), never as a canvas gradient, which Safari spoils.
 *
 * A plain module used by jadushabd.js; it registers nothing.
 */

import { cardHand, holdHand } from './jadu-folk.js';
import { as, finished as made, glowStar, picture, softBox, softDot, sprites, turned } from './finish-kit.js';
import { place } from './terrain.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** A number from 0 to 1 for the i-th of many, the same every time. */
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

/** How long before the end of a step the right card lights by itself, in seconds. */
const BY_ITSELF = 4.5;
/** The cards rise this long after the turn has begun, and can be chosen a moment later. */
const RISE = 0.7, OPEN = 1.35;
/** The orb leaves this long after the right choice, and this is how long it flies. */
const FLY = 0.45, FLIGHT = 1.35;

/** How tall the bubble's sheet is (it is 1.6 metres wide). */
const BUBBLE = 0.8667;
/** The three cards: low in front of the child, under every face. In metres. */
const CARD = { x: 0.575, y: 0.7, z: -1.6, wide: 0.52, tall: 0.235, lean: -0.24, turn: 0.2 };
const CREAM = '#fff6e2', INK = '#3b2238';

/* ------------------------------------------------------------ letters -- */

const faces = {};
const FONT = { hi: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['JaduOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) {
  const [name, file] = FONT[lang] ?? [];
  if (!name) return null;
  return (faces[name] ??= { ready: false, load: new FontFace(name, `url(lib/fonts/${file})`).load().then((f) => { document.fonts.add(f); faces[name].ready = true; }).catch((e) => { faces[name].ready = true; console.error('[jadukhel] could not load letters', e); }) });
}
/** A canvas that is a picture on a flat plate, `wide` by `tall` metres. */
function sheet(w, h, wide, tall, order) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  mesh.renderOrder = order; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return { canvas, map, mesh, c: canvas.getContext('2d') };
}
/**
 * Set a text in at most `most` lines, as large as fits in w by h and never
 * larger than `size`: lines of nearly one length. Gives { size, lines, wide, step }.
 */
function fit(c, text, lang, w, h, size, most) {
  const own = FONT[lang]?.[0], words = text.split(' ');
  const font = (px) => (own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`);
  for (let px = size; px > 10; px *= 0.95) {
    c.font = font(px);
    const step = px * (own ? 1.34 : 1.16), rows = Math.min(most, Math.floor(h / step));
    if (rows < 1) continue;
    const long = (list) => c.measureText(list.join(' ')).width;
    const wrap = (limit) => { const lines = [[]]; for (const word of words) { const line = lines[lines.length - 1]; if (line.length && long([...line, word]) > limit) lines.push([word]); else line.push(word); } return lines; };
    const full = wrap(w);
    if (full.length > rows || full.some((l) => long(l) > w)) continue;
    // The narrowest that still takes no more lines: so no word is left alone on the last one.
    let best = full;
    for (let limit = w; limit > w * 0.3; limit *= 0.96) { const l = wrap(limit); if (l.length > full.length) break; best = l; }
    // A little smaller, when that saves a word from being alone.
    if (best.length > 2 && best[best.length - 1].length === 1 && px > size * 0.84) continue;
    return { font: c.font, size: px, lines: best.map((l) => l.join(' ')), wide: Math.max(...best.map(long)), step, own };
  }
  return null;
}
function write(c, set, x, y, color) {
  c.font = set.font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = color; c.strokeStyle = color; c.lineJoin = 'round'; c.lineWidth = set.own ? set.size * 0.055 : 0;
  const first = y - (set.step * (set.lines.length - 1)) / 2 + set.size * (set.own ? 0.33 : 0.35);
  set.lines.forEach((line, i) => { c.fillText(line, x, first + i * set.step); if (set.own) c.strokeText(line, x, first + i * set.step); });
}
const plate = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

/* -------------------------------------------------- the hands on cards -- */

/**
 * How the small hand on a card is held, and how it moves: `f` is where its
 * fingers point and `n` where its palm looks (the child is at +z).
 */
const POSES = {
  wave: { hold: 'open', f: [0, 1, 0], n: [0, 0, 1], move: (h, t) => { h.rotation.z = 0.36 * Math.sin(t * 7); } },
  join: { hold: 'flat', f: [0, 1, 0.12], n: [1, 0, 0.35], pair: true, move: (h, t) => { h.rotation.x = 0.13 * (1 + Math.sin(t * 2.2)); } },
  ask: { hold: 'give', f: [-0.85, 0.12, 0.5], n: [0, 0.75, 0.7], up: 0, move: (h, t) => { h.position.y += 0.012 * Math.sin(t * 2.6); } },
  heart: { hold: 'give', f: [-0.85, 0.05, 0.5], n: [0, 0.85, 0.55], up: -0.035, heart: true, move: (h, t) => { h.position.y += 0.006 * Math.sin(t * 2.2); } },
  one: { hold: 'one', f: [0, 1, 0], n: [0, 0, 1], move: (h, t) => { h.rotation.z = 0.1 * Math.sin(t * 2.4); } },
  wait: { hold: 'flat', f: [0, 1, 0.04], n: [0, 0, 1], move: (h, t) => { h.rotation.x = 0.12 * Math.sin(t * 2.0); } },
  point: { hold: 'one', f: [-1, 0.12, 0.3], n: [0, -0.4, 1], move: (h, t) => { h.position.x -= 0.022 * Math.max(0, Math.sin(t * 5)); } },
  down: { hold: 'thumb', f: [-1, 0, 0.1], n: [0, 0, 1], up: 0.02, move: (h, t) => { h.position.y -= 0.014 * Math.max(0, Math.sin(t * 4.5)); } },
  push: { hold: 'open', f: [0, 1, -0.05], n: [0, 0, 1], move: (h, t) => { const k = Math.max(0, Math.sin(t * 5)); h.position.z += 0.045 * k; h.rotation.x = 0.22 * k; } },
  stop: { hold: 'flat', f: [0, 1, 0], n: [0, 0, 1], move: (h, t) => { h.position.z += 0.02 * Math.max(0, Math.sin(t * 3.2)); } },
  grab: { hold: 'grab', f: [0, 1, 0.25], n: [0, -0.2, 1], move: (h, t) => { h.position.z += 0.02 * Math.sin(t * 5); } },
  fist: { hold: 'fist', f: [0, 1, 0], n: [0, 0, 1], move: (h, t) => { h.position.y += 0.014 * Math.sin(t * 9); } },
  shoo: { hold: 'open', f: [0, 1, 0.1], n: [0, 0, -1], move: (h, t) => { h.rotation.z = 0.3 * Math.sin(t * 5); } },
  first: { hold: 'thumb', f: [-1, 0, 0.1], n: [0, 0, -1], up: -0.02, move: (h, t) => { h.position.y += 0.014 * Math.max(0, Math.sin(t * 6)); } },
};
const PALM = 0.185;
/** The round tab behind it. */
const TAB = 0.116;

/** A plump red heart, its middle at the origin. */
function heart() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.95, 1.05, 0, 0.45); s.bezierCurveTo(0.95, 1.05, 1.5, 0.1, 0, -0.9);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.13, bevelSegments: 3, curveSegments: 8 });
  g.translate(0, 0, -0.1); g.scale(0.034, 0.034, 0.034);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e0353f', roughness: 0.35 }));
  mesh.userData.castShadow = false;
  return mesh;
}

/* ------------------------------------------------------------ the game -- */

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), ONE = new THREE.Vector3();
const FIRE = ['#ffa410', '#ff8fbb', '#ffc83a', '#ac92ff', '#ffd76a', '#6fd9c2'];

/** Where the sky lanterns rise, as seen from the child (sideways for each metre away): beside the words and the tree, not behind them. */
const ASIDE = [-0.95, 0.15, 0.86, -0.72, 0.24, -0.62, 1.0, 0.1, -0.84, 0.72, -1.05, 0.19, 0.93, -0.67];

export class Khel {
  /** `lanterns`: where the seven of the tree hang; `size`: how tall and wide their paper is. */
  constructor({ el, root, lanterns, size }) {
    this.el = el; this.root = new THREE.Group(); root.add(this.root);
    this.lanterns = lanterns;
    this.number = 0; this.last = 0; this.picks = [];
    this.fire = sprites(200, glowStar(), { glow: 0.3, order: 6 });
    this.halo = sprites(110, softDot(), { glow: 0.45, order: 5 });
    this.root.add(this.fire.mesh, this.halo.mesh);
    this.paper = this.litPaper(size); this.root.add(this.paper);
    this.bubble = sheet(1536, 832, 1.6, BUBBLE, 7); this.bubble.mesh.visible = false; this.root.add(this.bubble.mesh);
    this.bubble.says = '';
    this.cards = [];
    this.sounds = [];
    this.paused = (event) => { if (event.detail?.paused) this.clap?.pause(); else if (this.clap && !this.clap.ended) this.clap.play().catch(() => {}); };
    document.querySelector('#stage')?.addEventListener('lesson-pause', this.paused);
  }

  /* ---- what is made when it is first shown ---- */

  /** Six-sided paper that glows from inside: for the lanterns of the tree, lit one by one. */
  litPaper({ tall, wide }) {
    const h = tall / 2, r = wide * 1.02, g = turned([[r * 0.78, h * 0.98], [r, h * 0.55], [r, -h * 0.55], [r * 0.78, -h * 0.98]], { across: 6, rows: 4 });
    return this.glowing(g, h, this.lanterns.length);
  }
  glowing(g, h, count) {
    const p = g.getAttribute('position'), paint = new Float32Array(p.count * 3), hot = new THREE.Color('#ffe9a0'), edge = new THREE.Color('#ff8a1c'), c = new THREE.Color();
    for (let i = 0; i < p.count; i += 1) { c.copy(hot).lerp(edge, smooth(Math.abs(p.getY(i) + h * 0.25) / (h * 1.15))); paint.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(paint, 3));
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, side: THREE.DoubleSide }), count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.visible = false;
    mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
    return mesh;
  }

  build() {
    const { wide, tall } = CARD, base = made([
      ...as('wood', { geometry: softBox(wide, tall, 0.03, 0.014), matrix: place(0, 0, -0.004), color: '#b9793f', shade: [0.92, 1.05] }),
      ...as('painted', { geometry: softBox(wide - 0.034, tall - 0.034, 0.022, 0.01), matrix: place(0, 0, 0.007), color: CREAM, shade: [0.97, 1.02] }),
      // A round tab behind the hand, so that it is seen in front of any clothes.
      ...as('plain', { geometry: new THREE.CylinderGeometry(TAB + 0.012, TAB + 0.012, 0.022, 28), matrix: place(0, tall / 2 + TAB * 0.72, -0.006, { rx: Math.PI / 2 }), color: '#b9793f', shade: [0.95, 1.03] }),
      ...as('plain', { geometry: new THREE.CylinderGeometry(TAB, TAB, 0.022, 28), matrix: place(0, tall / 2 + TAB * 0.72, -0.001, { rx: Math.PI / 2 }), color: '#3f8f9c', shade: [0.95, 1.03] }),
    ], { casts: true });
    const rim = softBox(wide + 0.03, tall + 0.03, 0.02, 0.0099, 1);
    for (let i = 0; i < 3; i += 1) {
      const group = new THREE.Group(), board = i ? new THREE.Mesh(base.geometry, base.material) : base, text = sheet(1024, 408, wide - 0.04, (wide - 0.04) * 0.3984, 4);
      Object.assign(board.userData, base.userData);
      text.mesh.position.z = 0.0192;
      const glow = new THREE.Mesh(rim, new THREE.MeshBasicMaterial({ color: '#ffc02e', fog: false, toneMapped: false, transparent: true })); glow.position.z = -0.016; glow.userData.castShadow = false; glow.visible = false;
      const spot = new THREE.Group(), hands = [cardHand(PALM)]; spot.position.set(0, tall / 2, 0.012);
      if (i === 0) hands.push(cardHand(PALM, -1));
      spot.add(...hands.map((h) => h.group)); group.add(board, text.mesh, glow, spot); group.visible = false; this.root.add(group);
      const card = { i, group, board, text, glow, spot, hands, warm: 0, over: new Set(), says: '', pose: null };
      card.hit = this.hitBox(card);
      this.cards.push(card);
    }
    this.heart = heart(); this.heart.visible = false;
  }
  /** What the ray meets: a plain box nobody sees, over the card and its hand; not there while the card cannot be chosen. */
  hitBox(card) {
    const box = document.createElement('a-entity');
    box.setAttribute('geometry', { primitive: 'box', width: CARD.wide + 0.03, height: CARD.tall + 0.2, depth: 0.05 });
    box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false });
    box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => {
      const mesh = box.getObject3D('mesh');
      if (!mesh || mesh.userData.only) return;
      const raycast = mesh.raycast;
      mesh.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(mesh, ray, hits); };
      mesh.userData.only = true; mesh.castShadow = false; mesh.receiveShadow = false; mesh.visible = false;
    };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only);
    box.addEventListener('click', () => this.choose(card.i));
    box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0));
    box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0));
    this.el.appendChild(box);
    return box;
  }

  /* ---- what is remembered ---- */

  /** Look at the clock, before anybody is moved. */
  see(number, step, t, T, lang) {
    if (number !== this.number || t < this.last - 0.4) { this.picks = []; this.rang = false; this.cards.forEach((c) => c.over.clear()); this.hush(); }
    Object.assign(this, { number, step, lang, game: step.game?.[lang] ?? step.game?.en, last: t, yours: T.yours, long: step.length / 1000 });
    this.playing = step.game?.right !== undefined;
    if (this.playing && !this.won && t >= this.long - BY_ITSELF) this.picks.push({ i: step.game.right, at: this.long - BY_ITSELF, right: true, alone: true });
  }
  get won() { return this.picks.find((p) => p.right) ?? null; }
  /** The second of the right choice, and of the last card that did not fit: Infinity while there is none. */
  get right() { return this.won?.at ?? Infinity; }
  get wrong() { return this.picks.filter((p) => !p.right).at(-1)?.at ?? Infinity; }
  open(i) {
    const t = this.last;
    return this.playing && !this.won && t > this.yours + OPEN && t < this.long - BY_ITSELF && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.6;
  }
  choose(i) { if (this.open(i)) this.picks.push({ i, at: this.last, right: i === this.step.game.right }); }
  /** How far each lantern of the tree is lit, 0 to 1: those of the steps before, and this step's once the orb has come. */
  lit(i, t) {
    const own = this.number - 2;
    return i < own ? 1 : i > own || !this.playing ? 0 : after(t, this.right + FLY + FLIGHT - 0.08, 0.5);
  }

  /* ---- each frame ---- */

  /**
   * Show the game at second `t`. `from` is who asks and who answers, each
   * { x, y, z }: the top of that head, in the room. `at` is where the bubble's
   * plate is: { x, y }, y its lower edge.
   */
  show(t, dt, { from, answers = from, at, sway }) {
    this.fire.begin(); this.halo.begin();
    this.tree(t, sway);
    const E = this.yours, W = this.right, own = this.playing && t > E;
    if (this.playing && !this.cards.length) this.build();
    this.cards.forEach((card) => this.card(card, own ? t : 0, dt));
    this.talk(t, from, answers, at);
    if (this.playing && t > W) {
      const big = !this.won.alone, o = answers;
      this.burst(t - W - 0.12, A.set(o.x, o.y - 0.3, o.z + 0.3), big ? 78 : 60, big ? 1 : 0.8);
      this.orb((t - W - FLY) / FLIGHT, B.set(o.x, o.y - 0.25, o.z + 0.3), C.fromArray(this.lanterns[this.number - 2]));
      this.burst(t - W - FLY - FLIGHT, A.fromArray(this.lanterns[this.number - 2]), 16, 0.75);
      if (!this.rang) { this.rang = true; if (t - W < 0.5) this.chime(o, big); }
    }
    if (this.step.act === 'bye') this.finale(t - E);
    else if (this.sky) this.sky.visible = false;
    this.fire.end(); this.halo.end();
  }

  /** The lanterns that are lit: glowing paper, and a round of soft light about each. */
  tree(t, sway) {
    let any = false;
    this.lanterns.forEach(([x, y, z], i) => {
      const k = this.lit(i, t), beat = 1 + 0.05 * Math.sin(t * 2.3 + i * 1.9) + 0.03 * Math.sin(t * 5.1 + i), s = Math.max(0.0001, k > 0 ? 1 : 0);
      any ||= k > 0;
      sway(i, M); M.scale(ONE.set(s, s * mix(0.4, 1, k), s)); this.paper.setMatrixAt(i, M);
      A.setFromMatrixPosition(M);
      if (k > 0) {
        this.halo.add(A.x, A.y, A.z + 0.3, 1.9 * beat * k, 1.9 * beat * k, '#ff9a2e', 0.5 * k);
        this.halo.add(A.x, A.y, A.z + 0.32, 0.85 * beat, 0.95 * beat, '#ffd98a', 0.65 * k);
      }
    });
    this.paper.visible = any; this.paper.instanceMatrix.needsUpdate = true;
  }

  card(card, t, dt) {
    const { i, group, glow, text, spot, hands } = card, E = this.yours, W = this.right, mine = i === this.step.game?.right;
    const miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity;
    const up = t ? pop(t, E + RISE + i * 0.13, 0.55) : 0, sink = after(t, miss, 0.55), leave = mine ? after(t, W + 1.0, 0.45) : after(t, W, 0.4), big = mine ? during(t, W, W + 1.2, 0.22) : 0;
    const size = up * (1 - leave);
    card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9);
    group.visible = size > 0.01;
    const s = i - 1;
    const x = s * CARD.x, y = CARD.y - 0.3 * (1 - clamp01(up)) - 0.05 * sink - 0.12 * leave + 0.02 * big, z = CARD.z + 0.03 * Math.abs(s) - 0.07 * sink + 0.03 * big;
    group.position.set(x, y, z); group.rotation.set(CARD.lean, -s * CARD.turn, 0);
    group.scale.setScalar(Math.max(0.001, size * (1 - 0.13 * sink) * (1 + 0.08 * card.warm + 0.1 * big)));
    if (card.hit.object3D) { card.hit.object3D.position.copy(group.position); card.hit.object3D.position.y += 0.07; card.hit.object3D.rotation.copy(group.rotation); }
    if (!group.visible) return;
    const shine = Math.max(card.warm, big);
    glow.visible = shine > 0.02; glow.material.opacity = shine; glow.scale.setScalar(mix(0.94, 1, shine));
    if (shine > 0.02) this.halo.add(x, y + 0.03, z - 0.04, 1.0, 0.7, '#ffb02e', 0.7 * shine);
    text.mesh.material.opacity = mix(1, 0.32, sink);
    // The words, when they are new.
    const says = `${this.lang}|${this.game.cards[i]}`, face = letters(this.lang);
    if (card.says !== says && (!face || face.ready)) {
      const { c, canvas, map } = text, set = fit(c, this.game.cards[i], this.lang, canvas.width - 70, canvas.height - 36, 150, 2);
      c.clearRect(0, 0, canvas.width, canvas.height);
      if (set) write(c, set, canvas.width / 2, canvas.height / 2, INK);
      map.needsUpdate = true; card.says = says;
    }
    // The hand.
    const kind = this.step.game.hands[i], pose = POSES[kind], calm = this.last * (1 + 0.35 * card.warm);
    if (card.pose !== kind) { card.pose = kind; hands.forEach((h, n) => { h.group.visible = n === 0 || Boolean(pose.pair); holdHand(h, pose.hold); }); if (pose.heart) spot.add(this.heart); }
    spot.scale.setScalar(mix(1, 0.8, sink));
    hands.forEach((h, n) => {
      if (!h.group.visible) return;
      const side = n ? -1 : 1, f = A.set(pose.f[0] * side, pose.f[1], pose.f[2]).normalize(), w = B.set(-pose.n[0] * side, pose.n[1], pose.n[2]); w.addScaledVector(f, -w.dot(f)).normalize();
      f.negate(); M.makeBasis(C.crossVectors(f, w), f, w); h.hand.quaternion.setFromRotationMatrix(M);
      h.hand.position.copy(f).multiplyScalar(PALM * (Math.abs(f.y) > 0.7 ? 0.02 : 0.5));
      if (pose.pair) h.hand.position.addScaledVector(w, -PALM * 0.085);
      h.group.position.set(0, (Math.abs(f.y) > 0.7 ? 0.012 : 0.07) + (pose.up ?? 0), 0.01); h.group.rotation.set(0, 0, 0);
      pose.move(h.group, calm * (sink > 0.5 ? 0 : 1) + i);
    });
    if (pose.heart) { this.heart.visible = true; this.heart.position.set(0.0, 0.125, 0.03); this.heart.scale.setScalar(1 + 0.09 * Math.sin(calm * 4.4)); }
    else if (this.heart.parent === spot) this.heart.visible = false;
  }

  /** Which line is up at second `t`: what, who says it, from when to when. */
  line(t) {
    const E = this.yours, W = this.right, G = this.game;
    if (!this.playing) {
      if (typeof G !== 'string') return null;
      // The welcome is two bubbles, one after the other: its first sentence, then the rest.
      const cut = this.number === 1 ? G.indexOf('! ') + 1 : 0, turn = E + 2.5;
      if (!cut) return { text: G, from: E, to: this.long - 0.15 };
      return t < turn ? { text: G.slice(0, cut), from: E, to: turn } : { text: G.slice(cut + 1), from: turn, to: this.long - 0.1 };
    }
    if (t >= W) {
      const turn = W + 2.1, end = Math.min(W + 5.6, this.long - 0.1);
      return t < turn ? { text: G.reply, from: W + 0.15, to: turn, answer: true } : { text: G.why, from: turn, to: end, answer: true };
    }
    const X = this.wrong;
    return t >= X ? { text: G.wrong, from: X + 0.1, to: Infinity, answer: true } : { text: G.ask, from: E + 0.15, to: Infinity };
  }
  talk(t, from, answers, at) {
    const line = this.line(t), { mesh } = this.bubble, face = letters(this.lang);
    mesh.visible = false;
    if (!line || (face && !face.ready)) return;
    const k = pop(t, line.from, 0.38) * (1 - after(t, line.to - 0.16, 0.16));
    if (k <= 0.01) return;
    const who = line.answer ? answers : from, tail = who ? Math.max(-0.5, Math.min(0.5, who.x - at.x)) : null, says = `${this.lang}|${line.text}|${tail === null ? '' : Math.round(tail * 12)}|${at.up ? 1 : 0}`;
    if (this.bubble.says !== says) { this.bubble.says = says; this.drawBubble(line.text, tail, at); }
    mesh.visible = true; mesh.scale.setScalar(k * (at.size ?? 1));
    // It grows out of its tail.
    mesh.position.set(at.x + (tail ?? 0) * (1 - k), at.y + (at.up ? -1 : 1) * (BUBBLE / 2 - 0.12) * k * (at.size ?? 1), at.z ?? -2.42);
  }
  /** A rounded plate with a tail; `tail` is how far from the middle it is, in metres. `up`: the tail points up; `px`, `most`: the size of the letters and how many lines. */
  drawBubble(text, tail, { up, px = 122, most = 4 }) {
    const { c, canvas, map } = this.bubble, W = canvas.width, H = canvas.height, per = W / 1.6, foot = 0.12 * per, pad = 44;
    c.clearRect(0, 0, W, H);
    const set = fit(c, text, this.lang, W - 150, H - foot - pad * 1.5 - 24, px, most);
    if (!set) return;
    const w = Math.max(520, set.wide + pad * 2.6), h = set.step * set.lines.length + pad * 1.5, x = (W - w) / 2, y = up ? foot : H - foot - h, fill = '#fffaf0', edge = '#e79a2b';
    const tx = W / 2 + Math.max(-w / 2 + 120, Math.min(w / 2 - 120, (tail ?? 0) * per)), tip = tx + Math.sign(tail || 0.01) * 30, root = up ? y + 12 : y + h - 12, end = up ? 8 : H - 8;
    c.lineWidth = 14; c.strokeStyle = edge; c.fillStyle = fill; c.lineJoin = 'round';
    const wedge = () => { c.beginPath(); c.moveTo(tx - 56, root); c.lineTo(tip, end); c.lineTo(tx + 56, root); c.closePath(); };
    if (tail !== null) { wedge(); c.stroke(); }
    plate(c, x, y, w, h, 64); c.stroke(); c.fill();
    if (tail !== null) { wedge(); c.fill(); }
    write(c, set, W / 2, y + h / 2, INK);
    map.needsUpdate = true;
  }

  /** Sparkles that fly out from one place, drift up a little, and go out. */
  burst(t, at, many, size) {
    if (t <= 0 || t > 2.1) return;
    for (let i = 0; i < many; i += 1) {
      const life = 1.25 + 0.75 * some(i, 1), k = t / life;
      if (k >= 1) continue;
      const v = 1 - (2 * (i + 0.5)) / many, a = i * 2.399963, q = Math.sqrt(1 - v * v), far = (0.45 + 0.75 * some(i, 2)) * size * (1 - (1 - k) ** 3), s = (0.1 + 0.1 * some(i, 3)) * size * Math.min(1, k * 9) * (1 - 0.45 * k);
      this.fire.add(at.x + Math.cos(a) * q * far * 1.25, at.y + v * far + 0.3 * k * k, at.z + Math.sin(a) * q * far * 0.4, s, s, FIRE[i % FIRE.length], (1 - k) ** 1.1 * (0.75 + 0.25 * Math.sin(t * 17 + i * 2)), t * (some(i, 4) - 0.5) * 3);
    }
    if (t < 0.6) this.halo.add(at.x, at.y, at.z, 2.0 * size * after(t, 0, 0.3), 2.0 * size * after(t, 0, 0.3), '#ffc65a', 0.75 * (1 - smooth(t / 0.6)));
  }

  /** The orb: up from the person, over in an arc, and down to the lantern, with a trail that fades. */
  orb(k, from, to) {
    if (k <= 0 || k > 1.35) return;
    const a = new THREE.Vector3(mix(from.x, to.x, 0.12), from.y + 1.1, mix(from.z, to.z, 0.15)), b = new THREE.Vector3(mix(from.x, to.x, 0.72), to.y + 1.0, mix(from.z, to.z, 0.7));
    for (let i = 13; i >= 0; i -= 1) {
      const q = k - i * 0.024;
      if (q <= 0 || q > 1) continue;
      const e = q * q * (3 - 2 * q) * 0.6 + q * 0.4, m = 1 - e, far = mix(1, 2.6, e), fade = (1 - i / 14) ** 1.5;
      A.copy(from).multiplyScalar(m ** 3).addScaledVector(a, 3 * m * m * e).addScaledVector(b, 3 * m * e * e).addScaledVector(to, e ** 3);
      const s = (i ? 0.17 * fade : 0.34) * far * Math.min(1, q * 8);
      this.halo.add(A.x, A.y, A.z, s * 1.5, s * 1.5, i ? '#ffb43a' : '#ffa92a', i ? 0.6 * fade : 0.95);
      this.fire.add(A.x, A.y, A.z + 0.02, i ? s * 0.8 : s, i ? s * 0.8 : s, i ? FIRE[i % FIRE.length] : '#fff3c4', i ? 0.7 * fade : 1, k * 4 + i);
    }
  }

  /** Fourteen paper lanterns go up into the sky behind them, slowly, each in its own time. */
  finale(t) {
    if (!this.sky) {
      this.sky = this.glowing(turned([[0.02, 0.27], [0.13, 0.25], [0.19, 0.12], [0.17, -0.1], [0.125, -0.25]], { across: 8, rows: 5 }), 0.26, 14); this.root.add(this.sky);
    }
    this.sky.visible = t > 0;
    if (t <= 0) return;
    for (let i = 0; i < 14; i += 1) {
      const a = t - i * 0.22, k = after(a, 0, 1.2), side = ASIDE[i], z = -6.5 - 5.5 * some(i, 5), rise = Math.max(0, a) * (0.62 + 0.25 * some(i, 6)) + 0.3 * k;
      A.set(side * -z + 0.18 * Math.sin(t * 0.5 + i), 1.25 + 0.5 * some(i, 7) + rise, z);
      Q.setFromAxisAngle(ONE.set(0, 0, 1), 0.07 * Math.sin(t * 0.8 + i * 2)); M.compose(A, Q, ONE.setScalar(Math.max(0.0001, k * (1.2 + 0.4 * some(i, 8))))); this.sky.setMatrixAt(i, M);
      if (k > 0) this.halo.add(A.x, A.y - 0.04, A.z + 0.25, 1.35 * k, 1.35 * k, '#ff9a35', 0.5 * k);
    }
    this.sky.instanceMatrix.needsUpdate = true;
    if (!this.rang) { this.rang = true; if (t < 0.5) this.applause(); }
  }

  /* ---- sound: made here, from where the person stands ---- */

  volume() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  /** Five soft bells going up. */
  chime(at, big) {
    try {
      const sound = THREE.AudioContext.getContext();
      if (sound.state !== 'running') return;
      const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener;
      out.gain.value = 0.16 * this.volume() * (big ? 1 : 0.7);
      pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z;
      out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, big ? 5 : 4).forEach((note, i) => [[1, 1], [2.76, 0.22]].forEach(([over, loud]) => {
        const bell = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.02 + i * 0.1;
        bell.frequency.value = note * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, from + 1.1);
        bell.connect(g); g.connect(out); bell.start(from); bell.stop(from + 1.15); this.sounds.push(bell);
      }));
      this.pan = pan;
    } catch { /* A device that cannot make the sound still has the light. */ }
  }
  applause() {
    this.clap = new Audio('assets/sfx/clapping.mp3'); this.clap.volume = clamp01(0.3 * this.volume());
    this.clap.play().catch(() => {});
  }
  hush() {
    for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ }
    this.sounds = []; this.pan?.disconnect(); this.pan = null;
    this.clap?.pause(); this.clap = null;
  }

  remove() {
    this.hush();
    document.querySelector('#stage')?.removeEventListener('lesson-pause', this.paused);
    for (const card of this.cards) { card.hit.remove(); card.hands.forEach((h) => h.skinOf.dispose()); }
    this.heart?.removeFromParent();
    this.heart?.geometry.dispose(); this.heart?.material.dispose();
    for (const many of [this.fire, this.halo]) { many.mesh.removeFromParent(); many.dispose(); }
    // The rest (cards, bubble, glowing paper) hangs under the play's root, which clears itself.
  }
}

/** For a game of another lesson (mankhel.js): its letters and its sheets. */
export { fit, letters, plate, sheet, write };

/** A tuft of small round leaves, for the crown of a tree: each leaf its own green, its edge soft. As numbers. */
export const leafTuft = (size = 256) => {
  const leaves = Array.from({ length: 26 }, (_, i) => { const a = i * 2.399963, r = 0.72 * Math.sqrt((i + 0.5) / 26); return { x: Math.cos(a) * r, y: Math.sin(a) * r, turn: a + 1.2 * (some(i, 1) - 0.5), long: 0.25 + 0.07 * some(i, 2), light: 0.66 + 0.4 * some(i, 3) }; });
  return picture(size, (x, y) => {
    let best = 0, tone = 0.7;
    for (const { x: lx, y: ly, turn, long, light } of leaves) {
      const dx = x - lx, dy = y - ly, u = (Math.cos(turn) * dx + Math.sin(turn) * dy) / long, v = (-Math.sin(turn) * dx + Math.cos(turn) * dy) / (long * 0.56);
      const d = Math.hypot(u, v * (1 + 0.35 * u)), in_ = 1 - smooth((d - 0.86) / 0.14);
      if (in_ > 0.02) { best = Math.max(best, in_); tone = mix(tone, light * (0.84 + 0.2 * (1 - Math.abs(v))) * (Math.abs(v) < 0.07 ? 1.1 : 1), in_); }
    }
    return [tone, tone, tone * 0.94, best];
  });
};
