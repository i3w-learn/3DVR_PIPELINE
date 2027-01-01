/**
 * The questions of "Let us measure" (paimana.js; khel: game). After steps 4 to 7 a short question is written, never spoken, and two or three cards come up: pictures of the lesson's own things, taken of them
 * here (`photos`), or numbers. The right one: bells and sparkles. One that does not fit shakes its head and grows pale; the others can still be chosen. Nobody has to play: before the round is over the right
 * card lights by itself.
 *
 * ONE thing is remembered: which cards were chosen in this step, and at which second. It is forgotten when the step changes or begins again. Letters are drawn on a canvas in plain colour, so that the browser
 * shapes Hindi, Marathi and Odia. Every sentence comes from ASK in tools/build/measurement.js. Registers nothing.
 */
import { glowStar, sprites } from './finish-kit.js';
import { F, X, Y, Z } from './paimana-natak.js';
import { clamp01, during, after, mix, quiet, some } from './paimana-stuff.js';

const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** The plates come up, and can be chosen, so long after the turn has begun; the right one lights by itself so long before the step ends (seconds). */
const RISE = 0.55, OPEN = 1.15; export const ALONE = 3.3;
/** Where the cards are in the picture of each place: middle, how far apart, the middle of the question at their left (pixels at 1280), how far off. */
const WHERE = { bench: { x: 800, y: 513, gap: 180, ask: [276, 513], d: 1.0, size: 1 }, taul: { x: 1040, y: 486, gap: 153, ask: [420, 499], d: 0.92, size: 0.85 }, jug: { x: 800, y: 488, gap: 155, ask: [330, 488], d: 0.92, size: 0.85 } };
/** In a headset the cards stand 1.3 m before the eyes, under what is asked about, and so much larger. */
const BIG = 1.35, LOW = -0.355, ASK = 0.385;
const WIDE = 162, TALL = 118, INK = '#4a2211', PAPER = '#eddfc0', DIGIT = '#c5281f', A = new THREE.Vector3();

const faces = {}, FONT = { hi: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], mr: ['JaduHindi', 'NotoSansDevanagari-Regular.ttf'], or: ['JaduOdia', 'NotoSansOriya-Regular.ttf'] };
/** The letters of a language, fetched once; English uses the device's own. */
function letters(lang) { const [name, file] = FONT[lang] ?? []; if (!name) return null; return (faces[name] ??= (() => { const f = { ready: false }; new FontFace(name, `url(lib/fonts/${file})`).load().then((x) => { document.fonts.add(x); }).catch((e) => console.error('[paimana] could not load letters', e)).finally(() => { f.ready = true; }); return f; })()); }
const fontOf = (lang, px) => { const own = FONT[lang]?.[0]; return own ? `${Math.round(px * 1.06)}px "${own}", sans-serif` : `800 ${Math.round(px)}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; };
function sheet(w, h, wide, tall, order) { const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const mesh = quiet(new THREE.Mesh(new THREE.PlaneGeometry(wide, tall), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }))); mesh.renderOrder = order; return { canvas, map, mesh, c: canvas.getContext('2d') }; }
/** A flat plate with round corners, in pixels. */
const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return new THREE.ShapeGeometry(s, 7); };
const plain = (more = {}) => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, transparent: true, depthTest: false, depthWrite: false, ...more });

export class Khel {
  /** `el`: the play's own entity; `set`: what all is laid out in. */
  constructor({ el, set }) {
    this.el = el; this.set = set; this.root = new THREE.Group(); set.add(this.root); this.number = 0; this.last = 0; this.picks = []; this.all = []; this.round = -1; this.r = null; this.cards = []; this.sounds = []; this.playing = false; this.fire = sprites(48, glowStar(), { glow: 0.3, order: 13 }); this.root.add(this.fire.mesh); this.ask = sheet(1400, 260, 700, 130, 11); this.ask.mesh.visible = false; this.root.add(this.ask.mesh); this.ask.says = '';
    const board = round(WIDE, TALL, 22), rim = round(WIDE + 14, TALL + 14, 28), foot = round(WIDE, TALL, 22); for (let i = 0; i < 3; i += 1) { const group = new THREE.Group(), glow = quiet(new THREE.Mesh(rim, plain({ color: '#ffb92a' }))), under = quiet(new THREE.Mesh(foot, plain({ color: '#b98a52' }))), plate = quiet(new THREE.Mesh(board, plain({ color: PAPER }))), digit = sheet(420, 260, WIDE * 0.94, (WIDE * 0.94 * 260) / 420, 10); under.position.y = -7; glow.renderOrder = 8; under.renderOrder = 8.5; plate.renderOrder = 9; const photo = quiet(new THREE.Mesh(round(WIDE - 8, TALL - 8, 18), plain({ toneMapped: true }))); { const p = photo.geometry.attributes.position, uv = photo.geometry.attributes.uv; for (let q = 0; q < p.count; q += 1) uv.setXY(q, p.getX(q) / (WIDE - 8) + 0.5, p.getY(q) / (TALL - 8) + 0.5); } photo.renderOrder = 10; photo.visible = false; group.add(glow, under, plate, digit.mesh, photo); group.visible = false; this.root.add(group); const card = { i, group, glow, under, plate, digit, photo, warm: 0, over: new Set(), of: null }; card.hit = this.target(card); this.cards.push(card); }
    for (const l of ['hi', 'mr', 'or']) letters(l);
  }
  get ready() { return Object.values(faces).every((f) => f.ready) && Boolean(this.photos); }
  /** A plain box nobody sees that the ray meets, there only while its plate can be chosen. */
  target(card) {
    const box = document.createElement('a-entity'); box.setAttribute('geometry', { primitive: 'box', width: 1, height: 1, depth: 0.05 }); box.setAttribute('material', { opacity: 0, transparent: true, depthWrite: false }); box.classList.add('clickable'); box.dataset.card = card.i;
    const only = () => { const m = box.getObject3D('mesh'); if (!m || m.userData.only) return; const raycast = m.raycast; m.raycast = (ray, hits) => { if (this.open(card.i)) raycast.call(m, ray, hits); }; m.userData.only = true; m.castShadow = m.receiveShadow = m.visible = false; };
    box.addEventListener('object3dset', only); box.addEventListener('loaded', only); box.addEventListener('click', () => this.choose(card.i)); box.addEventListener('mouseenter', (e) => card.over.add(e.detail?.cursorEl ?? 0)); box.addEventListener('mouseleave', (e) => card.over.delete(e.detail?.cursorEl ?? 0)); this.el.appendChild(box); return box;
  }
  /** The rounds of a step: when each begins and ends. */
  rounds(step) { const n = step.rounds?.length ?? 0, each = (step.length - step.long) / Math.max(1, n); return Array.from({ length: n }, (_, k) => ({ ...step.rounds[k], from: step.long + k * each, to: step.long + (k + 1) * each })); }
  /** Look at the clock, before anybody is moved. */
  see(number, step, t, lang) {
    if (number !== this.number || t < this.last - 0.4) { this.all = this.rounds(step); this.picks = []; this.rang = -1; this.cards.forEach((c) => c.over.clear()); this.hush(); } const n = this.all.findLastIndex((r) => t >= r.from - 0.05), r = this.all[n]; if (this.round !== n) { this.round = n; this.picks = []; this.rang = -1; } this.playing = Boolean(r); Object.assign(this, { number, step, lang, last: t, r, yours: r ? r.from : 1e6, itself: r ? r.to - ALONE : 1e6 }); if (this.playing && !this.won && t >= this.itself) this.picks.push({ i: r.right, at: this.itself, right: true, alone: true });
  }
  get won() { return this.picks.find((p) => p.right) ?? null; }
  /** The second of the right choice: Infinity while there is none. */
  get right() { return this.won?.at ?? Infinity; }
  open(i) { const t = this.last; return this.playing && i < this.r.cards.length && !this.won && t > this.yours + OPEN && t < this.itself && !this.picks.some((p) => p.i === i) && t - Math.max(-9, ...this.picks.map((p) => p.at)) > 0.12; }
  choose(i) { if (this.open(i)) this.picks.push({ i, at: this.last, right: i === this.r.right }); }
  /** Each frame. */
  show(t, dt, part, lens = null) {
    this.root.visible = this.playing && t > this.yours - 0.05; for (const c of this.cards) if (!this.root.visible) c.group.visible = false; if (!this.root.visible) return; const flat = WHERE[part], P = lens ? { ...flat, x: 0, y: 0, gap: 180, ask: [0, 0], at: (px, py) => lens.air((px * BIG) / F, LOW - (py * BIG) / F, lens.d), above: lens.air(0, ASK, lens.d) } : { ...flat, at: (px, py) => [X(part, px, flat.d), Y(part, py, flat.d), Z(part, flat.d)] }, k = lens ? (lens.d * BIG) / F : P.d / F, W = this.right, mid = (this.r.cards.length - 1) / 2; this.mid = mid; this.fire.begin(); this.cards.forEach((c) => { if (c.i < this.r.cards.length) this.card(c, t, dt, part, P, k * (lens ? 1 : flat.size)); else c.group.visible = false; }); this.talk(t, part, P, k);
    if (t > W) { const at = P.at(P.x + (this.r.right - mid) * P.gap, P.y); this.burst(t - W - 0.03, [at[0], at[1], at[2] + 0.03], this.won.alone ? 16 : 26, 110 * k); if (this.rang !== this.round) { this.rang = this.round; if (t - W < 0.5) this.chime(this.set.localToWorld(A.set(...at)), !this.won.alone); } } this.fire.end();
  }
  card(card, t, dt, part, P, k) {
    const { i, group, glow, under, plate, digit } = card, E = this.yours, W = this.right, g = this.r, mine = i === g.right, miss = this.picks.find((p) => p.i === i && !p.right)?.at ?? Infinity, rise = clamp01((t - E - RISE - i * 0.10) / 0.45), up = pop(t, E + RISE + i * 0.10, 0.45), sink = after(t, miss, 0.45), leave = mine ? after(t, W + 1.3, 0.4) : after(t, W, 0.35), big = mine ? during(t, W, W + 1.6, 0.12, 0.3) : 0; card.warm += ((card.over.size && this.open(i) ? 1 : 0) - card.warm) * Math.min(1, dt * 9);
    const clear = Math.min(1, rise * 2.2) * (1 - leave), px = P.x + (i - this.mid) * P.gap, py = P.y + 6 * sink + 1.5 * Math.sin(this.last * 1.6 + i * 1.3), s = k * (0.5 + 0.5 * up) * (1 - 0.10 * sink) * (1 + 0.03 * card.warm + 0.05 * big); group.visible = clear > 0.01; group.position.set(...P.at(px, py)); /* one that does not fit shakes its head, kindly, and grows pale */ group.rotation.set(0, sink > 0 ? 0.45 * Math.sin((t - miss) * 11) * Math.exp(-(t - miss) * 2.4) : 0, 0); group.scale.setScalar(s);
    if (card.hit.object3D) { group.updateWorldMatrix(true, false); const o = card.hit.object3D; this.el.object3D.worldToLocal(o.position.setFromMatrixPosition(group.matrixWorld)); const m = this.set.scale.x * k; o.scale.set((WIDE + 6) * m, (TALL + 6) * m, 1); }
    if (!group.visible) return; const pale = clear * mix(1, 0.40, sink); plate.material.opacity = under.material.opacity = clear * mix(1, 0.75, sink); digit.mesh.material.opacity = pale; const shine = Math.max(card.warm, big); glow.visible = shine > 0.02; glow.material.opacity = shine * (1 - leave);
    const f = g.cards[i], photo = f.pic ? this.photos?.[f.pic] : null; digit.mesh.visible = !photo; card.photo.visible = Boolean(photo); if (photo) { if (card.photo.material.map !== photo.texture) { card.photo.material.map = photo.texture; card.photo.material.needsUpdate = true; } card.photo.material.opacity = pale; }
    const of = JSON.stringify(f); if (card.of !== of && !photo && f.n !== undefined) { card.of = of; const { c, map } = digit; c.clearRect(0, 0, 420, 260); c.font = '800 200px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = DIGIT; c.strokeStyle = DIGIT; c.lineWidth = 6; c.lineJoin = 'round'; c.fillText(String(f.n), 210, 202); c.strokeText(String(f.n), 210, 202); map.needsUpdate = true; }
  }
  /** Pictures of the lesson's own things: `shots`: { name: [what is seen, where the camera stands, what it looks at, how wide] }, taken once, by the light of the market. */
  take(renderer, scene, shots, big = 1) {
    const S = this.set; S.updateWorldMatrix(true, true); const room = (p) => S.localToWorld(new THREE.Vector3(...p));
    const was = { to: renderer.getRenderTarget(), xr: renderer.xr.enabled, auto: renderer.shadowMap.autoUpdate, back: scene.background, fog: scene.fog, alpha: renderer.getClearAlpha(), hue: renderer.getClearColor(new THREE.Color()) }, LAYER = 7, lamps = []; scene.traverse((o) => { if (o.isLight) { o.layers.enable(LAYER); lamps.push(o); } }); renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; scene.background = null; scene.fog = null; renderer.setClearColor('#ffe9bd', 1); this.photos = {};
    for (const [name, { what, from, to, wide, before, done, up, back = '#ffe3ae' }] of Object.entries(shots)) { before?.(); what.updateWorldMatrix(true, true); const seen = []; what.traverse((o) => { if (o.isMesh) { o.layers.enable(LAYER); o.userData.got = o.receiveShadow; o.receiveShadow = false; seen.push(o); } }); const hid = []; for (let o = what; o; o = o.parent) if (!o.visible) { hid.push(o); o.visible = true; } const cam = new THREE.OrthographicCamera((-wide * big) / 2, (wide * big) / 2, (wide * big * TALL) / WIDE / 2, (-wide * big * TALL) / WIDE / 2, 0.01, 8); cam.layers.set(LAYER); cam.position.copy(room(from)); if (up) cam.up.set(...up); cam.lookAt(room(to)); cam.updateMatrixWorld(); const T = new THREE.WebGLRenderTarget(WIDE * 2, TALL * 2, { samples: 4, type: THREE.HalfFloatType }); renderer.setRenderTarget(T); renderer.setClearColor(back, 1); renderer.clear(); renderer.render(scene, cam); this.photos[name] = T; for (const o of seen) { o.layers.disable(LAYER); o.receiveShadow = o.userData.got; } for (const o of hid) o.visible = false; done?.(); }
    renderer.setRenderTarget(was.to); renderer.setClearColor(was.hue, was.alpha); scene.background = was.back; scene.fog = was.fog; renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.auto; for (const l of lamps) l.layers.disable(LAYER);
  }
  /** The question; it goes when it is answered. */
  talk(t, part, P, k) {
    const { mesh, c, canvas, map } = this.ask, ink = letters(this.lang), text = this.r.ask[this.lang] ?? this.r.ask.en, high = Boolean(P.above), up = pop(t, this.yours + 0.25, 0.38) * (1 - after(t, this.right + 0.9, 0.3)); mesh.visible = up > 0.01 && (!ink || ink.ready); if (!mesh.visible) return; const says = `${this.lang}|${text}|${high}`;
    if (this.ask.says !== says) { this.ask.says = says; const W = canvas.width, H = canvas.height, px = ink ? 80 : 74; c.clearRect(0, 0, W, H); c.font = fontOf(this.lang, px); /* high up in a headset a long question stands in two lines, so that its letters can be large */ const words = text.split(' '), half = high && c.measureText(text).width > 760 ? words.reduce((b, _, i) => { const d = Math.max(c.measureText(words.slice(0, i).join(' ')).width, c.measureText(words.slice(i).join(' ')).width); return i && d < b[1] ? [i, d] : b; }, [0, 1e9])[0] : 0, rows = half ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [text], w = Math.max(...rows.map((q) => c.measureText(q).width)) + 110, h = 132 + 92 * (rows.length - 1), x = (W - w) / 2, y = (H - h) / 2, r = 60; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = '#ece0c8'; c.fill(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = INK; c.lineJoin = 'round'; c.lineWidth = px * 0.05; rows.forEach((q, i) => { const yy = H / 2 + (i - (rows.length - 1) / 2) * 92 + px * (ink ? 0.31 : 0.35); c.fillText(q, W / 2, yy); if (ink) c.strokeText(q, W / 2, yy); }); this.ask.fit = high ? 1.60 : Math.min(1, 940 / w); map.needsUpdate = true; }
    mesh.material.opacity = Math.min(1, up * 1.4); mesh.scale.setScalar(k * this.ask.fit * (0.7 + 0.3 * up)); mesh.position.set(...(P.above ?? P.at(...P.ask)));
  }
  /** Sparkles that fly out from one place, drift up a little, and go out. */
  burst(t, [x, y, z], many, size) { if (t <= 0 || t > 1.7) return; const FIRE = ['#ffa410', '#ff8fbb', '#ffc83a', '#ffd76a', '#8fd9a2']; for (let i = 0; i < many; i += 1) { const k = t / (1.0 + 0.6 * some(i, 1)); if (k >= 1) continue; const a = i * 2.399963, far = (0.7 + (0.35 + 0.7 * some(i, 2)) * (1 - (1 - k) ** 3)) * size, s = (0.14 + 0.10 * some(i, 3)) * size * Math.min(1, k * 9) * (1 - 0.45 * k); this.fire.add(x + Math.cos(a) * far * 1.2, y + Math.sin(a) * far * 0.8, z, s, s, FIRE[i % 5], (1 - k) ** 1.1, t * (some(i, 4) - 0.5) * 3); } }

  /* ---- sound: made here, from where it is seen; quiet beside the voice ---- */
  volume() { return Number(document.querySelector('#voice')?.components?.sound?.data?.volume ?? 1); }
  bells(at, notes, loud, apart, long) {
    try { const sound = THREE.AudioContext.getContext(); if (sound.state !== 'running') return; const out = sound.createGain(), pan = sound.createPanner(), ear = this.el.sceneEl.audioListener; out.gain.value = loud * this.volume(); pan.panningModel = 'HRTF'; pan.refDistance = 2; pan.positionX.value = at.x; pan.positionY.value = at.y; pan.positionZ.value = at.z; out.connect(pan); pan.connect(ear?.getInput?.() ?? sound.destination);
      notes.forEach((note, i) => [[1, 1], [2.76, 0.22]].forEach(([over, k]) => { const bell = sound.createOscillator(), g = sound.createGain(), from = sound.currentTime + 0.01 + i * apart; bell.frequency.value = note * over; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(k, from + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, from + long); bell.connect(g); g.connect(out); bell.start(from); bell.stop(from + long + 0.05); this.sounds.push(bell); if (this.sounds.length > 40) this.sounds.splice(0, 20); })); setTimeout(() => pan.disconnect(), (notes.length * apart + long + 0.4) * 1000);
    } catch { /* a device that cannot make the sound still has the light */ }
  }
  chime(at, big) { this.bells(at, [523.25, 659.25, 783.99, 1046.5, 1318.5].slice(0, big ? 5 : 4), big ? 0.15 : 0.1, 0.1, 1.1); }
  hush() { for (const s of this.sounds) try { s.stop(); } catch { /* it had ended */ } this.sounds = []; }
  remove() { this.hush(); for (const c of this.cards) { c.hit.remove(); c.digit.map.dispose(); } this.ask.map.dispose(); for (const t of Object.values(this.photos ?? {})) t.dispose(); this.fire.mesh.removeFromParent(); this.fire.dispose(); }
}
