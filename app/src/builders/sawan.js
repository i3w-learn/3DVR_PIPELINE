/**
 * "Rain, rain, go away": little Johnny and his big sister on the edge of the
 * veranda, the yard in the rains, and the great dark cloud that answers them.
 * The lines are sung; every act goes by the second its word is sung (the plan
 * comes from tools/build/rhymerainrain.js, the seconds from
 * tools/build/rainrain-times.json and the clips themselves).
 *
 * The sky is in sawan-sky.js, the house in sawan-house.js, trees and grass in
 * sawan-green.js, the yard and its water in sawan-place.js, the rain in
 * sawan-rain.js, what the sun does after it (rainbow, beams, glitter, splashes) in
 * sawan-shine.js, umbrella, boat and frog in sawan-props.js, the two children in
 * sawan-kids.js and what they do in sawan-acts.js, the game in sawan-khel.js.
 *
 * WEATHER. `weather` gives for any second of any step how hard it rains, how
 * the wind goes, where the great cloud is and how big and dark, and how much of
 * the sun has come. Everything else follows from that one row.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of
 * the step, and in the first second or so of a step it is mixed out of the last
 * step going on (`flow`). So nothing jumps, a pause holds all still, and Back,
 * Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { loadOutlines } from './letter3d.js';
import { feel, settle, trail } from './jadu-folk.js';
import { letGo, softDot, sprites, studioLight } from './finish-kit.js';
import { DRAWN } from './manghar-probe.js';
import { letPeopleGo } from './manghar-skin.js';
import { mood } from './sawan-sky.js';
import { BALL, Yard } from './sawan-place.js';
import { Rain } from './sawan-rain.js';
import { Shine } from './sawan-shine.js';
import { Frog, paperBoat, Umbrella } from './sawan-props.js';
import { LIES, Players } from './sawan-acts.js';
import { RainKhel } from './sawan-khel.js';
import { F, G, STEP, TREAD, blend, clamp01, into, mix, outOf, smooth, some } from './sawan-stuff.js';

const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** The set stands so much further off than its numbers say; a close moment brings it nearer. */
const BACK = 0.25;
/** How long a new step is mixed out of the last one. */
const FLOW = 1.3;
/** The word over the yard, on the dark of the great cloud. */
const WORD = { x: 1.2, y: 3.27, z: -3.5, cap: 0.36, row: 0.42, small: 0.29, hindi: 0.17 }, GOLD = '#ffc53a', CREAM = '#fff1d2';

/** Solid letters from the outlines, gold, paler at the top and dark on their sides. */
function solidWord(font, text, color, cap) {
  const shapes = []; let pen = 0;
  for (const char of [...text]) {
    const glyph = font.glyphs[char]; if (!glyph) { pen += 0.3; continue; }
    const path = new THREE.ShapePath(), s = 1 / font.unitsPerEm, at = pen, x = (v) => v * s + at;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), -c[2] * s); else if (c[0] === 'L') path.lineTo(x(c[1]), -c[2] * s);
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s); else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), -c[2] * s, x(c[3]), -c[4] * s, x(c[5]), -c[6] * s); else if (c[0] === 'Z') path.currentPath?.closePath();
    }
    shapes.push(...path.toShapes(false)); pen += glyph.advance * s + 0.06;
  }
  const size = cap / 0.714, geometry = new THREE.ExtrudeGeometry(shapes, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 1, curveSegments: 4 });
  geometry.translate(-(pen - 0.06) / 2, 0, 0); geometry.scale(size, size, size);
  const p = geometry.getAttribute('position'), tone = new Float32Array(p.count * 3), n = geometry.getAttribute('normal');
  for (let i = 0; i < p.count; i += 1) { const k = clamp01(p.getY(i) / cap), front = smooth((n.getZ(i) - 0.2) / 0.7), up = 0.5 + 0.5 * n.getY(i), v = mix(0.3 + 0.28 * up, 0.8 + 0.26 * k, front); tone.set([v, v * mix(0.86, 1.02, k), v * mix(0.6, 1.25, k)], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3)); geometry.clearGroups();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[sawan] could not load the Hindi letters', e)));
/** Hindi, set by the browser's own shaper so every sign sits where it should. */
function flatWord(text, tall) {
  const SIZE = 128, PAD = 40, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: CREAM, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 4;
  loadHindi().then(() => {
    const c = canvas.getContext('2d'), font = `${SIZE}px "JaduHindi", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.lineJoin = 'round'; c.fillText(text, PAD, SIZE * 1.25); c.strokeText(text, PAD, SIZE * 1.25); map.needsUpdate = true;
    const metre = tall / (SIZE * 0.62); mesh.scale.set(canvas.width * metre, canvas.height * metre, 1);
  }); return mesh;
}

AFRAME.registerComponent('sawan', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 9.4; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), far = new THREE.Group(), set = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set });
    this.light = studioLight(root, { color: '#d3e2f8', strong: 1.1, from: [4.2, 3.0, -5.8] }); this.yard = new Yard(far, set); this.rain = new Rain(set); this.shine = new Shine(root, set); this.kids = new Players(set); this.game = new RainKhel({ el: this.el, root });
    this.brolly = new Umbrella(set); this.boat = paperBoat(); set.add(this.boat); this.frog = new Frog(this.el, set);
    this.kind = new THREE.PointLight('#ffc894', 0, 3.4, 1.3); this.kind.castShadow = false; set.add(this.kind); this.under = sprites(24, softDot(), { flat: true, order: -4 }); set.add(this.under.mesh);
    this.world = {
      clock: (i, t) => this.starts[i] + t, origin: (i) => this.origin(i), lang: 'en', length: (i) => this.plan.steps[i].length, runs: () => this.sec(this.plan.steps[5].at.runs), breeze: (i, t) => this.weather(this.plan.steps[i], t, this.starts[i] + t).wind * 1.6,
      won: (i) => (this.last && this.last.i === i && this.now?.i !== i ? this.last.won : this.game.number === i + 1 ? this.game.right : i > 0 && i < 5 ? 0 : Infinity),
    }; this.words = new Map(); this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { rows, hindi } of this.plan.steps) {
        if (!rows) continue; const key = rows.join(' '); if (this.words.has(key)) continue; const g = new THREE.Group(), cap = rows.length > 1 || key.length > 5 ? WORD.small : WORD.cap; g.visible = false;
        g.userData.parts = rows.map((r, i) => { const m = solidWord(font, r, GOLD, cap); m.position.y = (rows.length - 1 - i) * WORD.row; g.add(m); return m; }); const hi = flatWord(hindi, WORD.hindi * (hindi.length > 12 ? 0.74 : 1)); hi.position.set(0, hindi.length > 12 ? -0.17 : -0.21, 0.03); g.add(hi); g.userData.more = hi; set.add(g); this.words.set(key, g);
      }
    });
    this.el.setObject3D('play', root);
  },

  /** Prints, shaders and the game's small pictures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { return getReady(this, how, () => this.game.done); },

  remove() {
    this.gone = true; this.game.remove(); this.kids.remove(); this.shine.remove(); this.brolly.remove(); this.frog.remove(); this.rain.remove(); this.yard.remove(); this.light.remove(); this.kind.dispose(); this.under.mesh.removeFromParent(); this.under.dispose();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } });
    letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = Math.min(Math.max(stepNumber(), 1), this.plan.steps.length), i = number - 1, t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.starts[i] + t, scene = this.el.sceneEl.object3D, { kids, set, yard } = this;
    // Where the lesson was when this step began: the new step grows out of that, also after Back and Next.
    if (this.now && this.now.i !== i) this.last = this.now; this.world.lang = this.spoken(); this.light.tick(); this.game.see(number, this.plan.steps[i], t, this.world.lang); this.now = { i, t, won: this.game.right }; if (this.el.sceneEl.renderer) this.game.portraits(scene, this.el.sceneEl.renderer);
    set.position.z = this.flow(i, t, (n, at) => this.near(this.plan.steps[n], at)) - BACK; set.position.x = this.flow(i, t, (n, at) => this.aside(this.plan.steps[n], at));
    const w = this.flow(i, t, (n, at) => this.weather(this.plan.steps[n], at, this.starts[n] + at)), h = mood(w); this.day = h.sunny;
    // Where the children were a moment ago, so that hair and cloth follow late; then now.
    const spot = (who) => { const b = who.group.position, p = who.hips.position; return { x: b.x + p.x, y: b.y + p.y, z: b.z + p.z, turn: 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w) + who.body.rotation.y + who.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), this.world); const was = kids.both.map(spot); kids.act(this.plan, i, t, this.world);
    kids.both.forEach((who, n) => { const now = spot(who), a = was[n], yaw = 2 * Math.atan2(who.group.quaternion.y, who.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(who, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); settle(who); feel(who, sec, clock); who.skinOf.sync(); });

    const things = kids.props; this.lay(things, clock); w.sway = things.sway;
    yard.show(h, clock, w, { sun: document.querySelector('#sun')?.getObject3D('light'), fill: document.querySelector('#sun-sky')?.getObject3D('light'), rim: this.light.rim, scene, renderer: this.el.sceneEl.renderer, seconds: sec, lit: () => scene.traverse((o) => { if (o.isLight) o.layers.enable(DRAWN); }) }); yard.reflect(kids.both);
    // Where a face is, no water runs before it. A palm held out gets its rope.
    const A = this.at ??= new THREE.Vector3(), room = (o) => { o.updateWorldMatrix(true, false); A.setFromMatrixPosition(o.matrixWorld); return [A.x - set.position.x, A.y, A.z - set.position.z]; }, heads = kids.both.map((who) => [...room(who.skull), who.R * 1.22]); let hand = null; if (kids.wet > 0) { kids.palmOf(0, 1, A); hand = [A.x - set.position.x, A.y, A.z - set.position.z]; }
    this.rain.show(clock, w, h, { heads, hand, roof: w.roof, cover: this.brolly });
    this.shine.show(clock, w, h, { splashes: [...kids.splashes, ...this.game.splashes(t)], lit: this.flow(i, t, (n, at) => this.colours(n, at)), leaves: w.leaves ?? 0 });
    this.kind.color.copy(h.sun).lerp(this.warm ??= new THREE.Color('#ffb672'), 0.75); const [p0, p1] = kids.both.map((who) => who.group.position); this.kind.position.set((p0.x + p1.x) / 2 + 0.55, (p0.y + p1.y) / 2 + 1.35, (p0.z + p1.z) / 2 + 1.25); this.kind.intensity = 1.35 * h.kind;
    this.flick(this.plan.steps[i], t); this.shades(); this.write(i, t, clock); this.turns(i, t, sec, heads, w);
  },

  /** Where the things are: what a hand holds goes with the hand. */
  lay({ ball, roll, boat, sail, brolly, frog }, clock) {
    const { kids, yard } = this, A = this.at ??= new THREE.Vector3(), z = this.set.position.z, inHand = (w, i, k, to) => { if (k <= 0) return to; kids.palmOf(w, i, A); return [mix(to[0], A.x - this.set.position.x, k), mix(to[1], A.y, k), mix(to[2], A.z - z, k)]; };
    yard.ball.position.set(...ball); yard.ball.rotation.set(0.3 + roll * 0.9, 0.5, 0.35 - roll * 0.55);
    this.boat.position.set(...inHand(0, 0, kids.boatHand ?? 0, boat)); if (kids.boatHand > 0) this.boat.position.y -= 0.03 * kids.boatHand; this.boat.rotation.set(sail[1], sail[0], 0.6 * sail[1], 'YXZ'); this.boat.scale.setScalar(Math.max(0.001, sail[2])); this.boat.visible = sail[2] > 0.02;
    // The umbrella lies on the floor; in her hand it goes with it. However she turns, it leans away from the child: her face stays free.
    const { held, hand, axis, open, spin } = brolly, low = [LIES[0], F + 0.03, LIES[1]], at = inHand(1, 0, held * hand, inHand(1, 1, held * (1 - hand), low)), turn = hand * 0.2 * Math.sin(kids.both[1].group.rotation.y + 0.3), c = Math.cos(turn), s = Math.sin(turn); this.brolly.show(at, [axis[0] * c + axis[2] * s, axis[1], axis[2] * c - axis[0] * s], open, spin); this.frog.show(frog, clock);
  },

  /** How far each colour of the rainbow is drawn in step `n` at second `t`: one is won after every line; after the rain it is whole. */
  colours(n, t) { const step = this.plan.steps[n], own = n - 1, won = this.world.won(n); return [0, 1, 2, 3, 4].map((b) => (b < own ? 1 : b > own ? 0 : step.act === 'sun' ? after(t, this.sec(step.at.sun) + 0.7, 2.6) : own >= 0 && own < 4 ? after(t, won + 0.45, 1.9) : 0)); },

  /** The game: who asks, and where the bubble is, so that it never lies over a face. */
  turns(i, t, sec, heads, w) {
    const act = this.plan.steps[i].act, number = i + 1, z = this.set.position.z, X = this.set.position.x, who = number === 2 || act === 'sun' ? 0 : 1, out = number > 5, stands = act === 'away', at = out ? { x: -0.42, y: 1.62, z: -1.95, size: 0.78 } : { x: -0.53, y: stands ? 1.86 : 1.57, z: -1.3, size: 0.6 }, [hx, , hz] = heads[out ? 1 : who], x = ((hx + X) / (0.22 - hz - z)) * (0.22 - at.z);
    this.game.show(t, sec, { from: { x: at.x + (x - at.x) / at.size, y: at.y, z: at.z }, at, off: z, aside: X, cloud: [w.boss[0], w.boss[1]] });
  },

  /** A number (or a set of numbers) of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const b = t < FLOW ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / FLOW)) : of(i, t); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length } : null; },
  /** A second that is another in each language. */
  sec(v) { return typeof v === 'number' ? v : v?.[this.world.lang] ?? v?.en ?? 0; },

  /** When they are out in the yard, all of it comes a little to the middle. */
  aside(step, t) { return step.act === 'sun' ? -0.5 * after(t, this.sec(step.at.runs) + 3.8, 2.8) : step.act === 'together' || step.act === 'bye' ? -0.5 : 0; },
  /** How much nearer the whole set comes, for the moments of faces and hands. */
  near(step, t) {
    if (step.act === 'hello') return 0.42 * during(t, this.sec(step.at.name) - 0.5, step.length + 2, 1.6); if (step.act === 'sun') return 0.42; if (step.act === 'together') return 0.42 + 0.2 * after(t, 0.6, 2.2); if (step.act === 'bye') return 0.62 - 0.2 * after(t, 0.4, 3); const end = (step.means?.[this.world.lang]?.[1] ?? step.sung) + 4.6; return 0.42 * (1 - after(t, end, 1.8));
  },

  /** The weather of a step at second `t`. */
  weather(step, t, clock) {
    const gust = 0.5 + 0.5 * Math.sin(clock * 0.31), w = { rain: 0.56, roof: 0.85, wet: 1, level: 0.66, wind: 0.38 + 0.22 * gust, heavy: 0.12, lamp: 1, sway: 0.05 * Math.sin(clock * 1.75) * (0.5 + gust), boss: [0.55 + 0.02 * Math.sin(clock * 0.2), 0.42, 1 + 0.012 * Math.sin(clock * 0.7)], much: 1, dark: 0.82, flash: 0, sun: 0, gold: 0, orb: [0.473, 0.506, 0.03], shine: 0 };
    if (step.act === 'shoo') {
      // It hears its name and swells a little; and then it answers: bigger, darker, and down it comes.
      const [l] = step.lines, end = l.words.at(-1)[1], M = step.means?.[this.world.lang], hears = during(t, l.from, end + 0.2, 0.5), pours = after(t, end + 0.3, 0.55) * (1 - 0.55 * after(t, end + 6.5, 3.5)); let hard = pours; if (M) hard = Math.max(pours * (1 - 0.35 * during(t, M[0] - 0.2, M[1] + 0.2, 0.4)), 0);
      w.rain = mix(0.56, 1, hard); w.roof = mix(0.85, 1, hard); w.heavy = mix(0.12, 0.85, hard); w.wind = mix(w.wind, 0.92, hard); w.boss[2] += 0.05 * hears + 0.15 * hard; w.boss[1] -= 0.02 * hard; w.dark = mix(0.82, 1, hard); w.flash = 0.7 * during(t, end + 0.5, end + 1.1, 0.24) * (0.75 + 0.25 * Math.sin(t * 40)); w.sway *= 1 + 1.3 * hard;
    }
    if (step.act === 'away') {
      // It hears them, and holds on: one more gust. Then they blow, and it lets go, slowly: it thins to the end of the step.
      const [l] = step.lines, M = step.means?.[this.world.lang], gust = during(t, l.to + 0.05, l.to + 1.55, 0.45), puff = M ? M[1] + 0.15 : l.to + 1.45, go = after(t, puff + 0.5, step.length - puff - 1), k = after(t, puff + 0.4, 2.2);
      w.rain = mix(mix(0.56, 0.24, Math.max(go, 0.45 * k)), 1, gust); w.roof = mix(mix(0.85, 0.55, go), 1, gust); w.heavy = mix(0.12 * (1 - go), 0.8, gust); w.dark = mix(mix(0.82, 0.52, go), 1, gust); w.wind = Math.max(w.wind, 0.95 * gust, 0.8 * during(t, puff + 0.4, puff + 3.2, 0.7)); w.boss = [0.55 + 0.1 * go, 0.42 + 0.03 * go, w.boss[2] * (1 - 0.2 * go) * (1 + 0.12 * gust)]; w.much = 1 - 0.14 * go; w.sun = 0.3 * go; w.ray = go * after(t, puff + 2.2, 4); w.lamp = 1 - 0.3 * go;
    }
    if (step.act === 'sun' || step.act === 'together') {
      const sun = step.act === 'sun', gone = this.sec(step.at.gone), out = this.sec(step.at.sun), e = sun ? after(t, gone, out - gone + 1.7) : 1, dry = sun ? after(t, gone - 0.2, 2.1) : 1, parts = sun ? after(t, gone, out - gone + 1.0) : 1;
      // The cloud goes off to the side, and on the word the sun stands there.
      Object.assign(w, { rain: 0.24 * (1 - dry), roof: mix(0.55, 0.2, dry), sun: mix(0.3, 1, e), dark: mix(0.52, 0.22, e), much: mix(0.86, 0.6, e), boss: [mix(0.65, 1.06, parts), mix(0.45, 0.4, parts), mix(0.8, 0.5, parts)], shine: sun ? after(t, gone + 0.1, 0.8) : 1, heavy: 0, wind: 0.3 + 0.14 * gust, lamp: 0.7 * (1 - e), ray: 1 - e, beams: sun ? after(t, out - 0.1, 1.8) * (1 - 0.35 * after(t, out + 6, 6)) : 0.62, steam: sun ? after(t, out + 1.6, 4) : mix(1, 0.4, after(t, 0, 5)), leaves: 1, bow: 1 });
      // The warm rain of the dance: it comes again with the first line, sings with them, and goes with the last.
      if (!sun) { const s = after(t, 1.6, 2.2) * (1 - after(t, step.at.chord, 2.5)); w.rain = 0.24 * s; w.roof = mix(0.2, 0.42, s); w.bow = 0.86; }
    }
    if (step.act === 'bye') {
      const e = after(t, 0, 3.2), sinks = after(t, 0.5, 3.6), hi = this.now?.i === step.number - 1 ? this.game.waving(t) : 0; Object.assign(w, { rain: 0.2 * hi, roof: 0.14, sun: 1, gold: e, dark: 0.55 + 0.2 * hi, much: 0.95, boss: [mix(0.74, 0.372, e) + 0.03 * Math.sin(t * 5.2) * hi, 0.3 + 0.012 * Math.sin(t * 10.4) * hi, 0.205 * (1 + 0.12 * hi)], shine: 1, orb: [mix(0.473, 0.198, sinks ** 1.25), mix(0.506, 0.398, sinks ** 0.8), mix(0.03, 0.053, sinks)], heavy: 0, wind: 0.22, lamp: e, beams: 0.62 - 0.2 * e, steam: 0.35, leaves: 1, bow: 1 - after(t, 0, 1.5) });
    }
    return w;
  },

  /** The water he flicks at her: drops that fly in bows from his hand. */
  flick(step, t) {
    const s = this.kids.flicked(step, t); if (s < 0 || s > 0.9) return; const { beads } = this.rain, A = this.at, z = this.set.position.z; this.kids.both[1].skull.getWorldPosition(A); const to = [A.x, A.y, A.z - z]; this.kids.palmOf(0, 1, A); const a = [[A.x, A.y, A.z - z], to];
    for (let q = 0; q < 22; q += 1) { const at = s - 0.14 * some(q, 81), k = at / 0.6; if (k <= 0 || k >= 1) continue; const [x0, y0, z0] = a[0], [x1, y1, z1] = a[1], j = (n) => some(q, 82 + n) - 0.5, size = 0.012 + 0.014 * some(q, 88); beads.add(mix(x0, x1 + 0.34 * j(0), k), mix(y0, y1 + 0.3 * j(1), k) + (0.34 + 0.3 * j(2)) * 4 * k * (1 - k) * 0.6, mix(z0, z1 + 0.16 + 0.2 * j(3), k), size, size * 1.35, '#f3f8ff', 0.95 * (1 - k ** 4)); }
    beads.end();
  },

  /** What stands or hangs over a floor darkens it. */
  shades() {
    const u = this.under, c = '#160d0a', A = this.at; u.begin(); const { ball } = this.yard, floor = (x, z) => { const [a, b] = into(x, z); return b < 0.02 && a < 1.45 ? F : b < TREAD.z && a < TREAD.x ? STEP : G; }, blot = (x, y, z, wide, much) => { const f = floor(x, z), up = Math.max(0, y - f); u.add(x, f + 0.007, z, wide * (1 + up), wide * 0.86 * (1 + up), c, much * clamp01(1 - up / 0.7)); };
    blot(ball.position.x, ball.position.y - BALL, ball.position.z, 0.23, 0.6); const { frog } = this.kids.props; blot(frog.x, frog.y, frog.z, 0.17, 0.55); if (this.boat.visible) blot(this.boat.position.x, this.boat.position.y, this.boat.position.z, 0.22, 0.4);
    this.kids.both.forEach((who) => { const [hx, hz] = [who.group.position.x, who.group.position.z]; const f = floor(hx, hz), up = Math.max(0, who.group.position.y + who.leg - f - 0.12); if (f === F) u.add(hx, F + 0.006, hz - 0.03, 0.5, 0.36, c, 0.62, -who.group.rotation.y); else u.add(hx, f + 0.006, hz, 0.42, 0.34, c, 0.36 * clamp01(1.5 - up), -who.group.rotation.y); for (const leg of who.legs) { leg.userData.foot.updateWorldMatrix(true, false); A.setFromMatrixPosition(leg.userData.foot.matrixWorld); A.x -= this.set.position.x; A.z -= this.set.position.z; const g = Math.min(floor(A.x, A.z), STEP), high = Math.max(0, A.y - g); u.add(A.x, g + 0.012, A.z + 0.03, 0.16 + high * 0.5, 0.22 + high * 0.5, c, 0.62 * clamp01(1 - high / 0.5), -who.group.rotation.y); } }); u.end();
  },

  /** The word over the yard: it pops up on the word that is said, and stays; what the last step left goes up and away. In the whole song each line brings its own. */
  write(i, t, clock) {
    // It stays at its height in the sky, over the rainbow, however near the yard has come.
    const tall = 1.26 + (WORD.y - 1.26) * ((0.22 - WORD.z - this.yard.set.position.z) / 3.55);
    for (const w of this.words.values()) w.visible = false;
    const say = (rows, from, at, gone, left = 0, over = 0) => {
      const w = rows && this.words.get(rows.join(' ')), k = 1 - gone; if (!w || k <= 0.01 || at < from) return; w.visible = true; w.position.set(WORD.x - left, tall + over - (rows.length > 1 ? 0.08 : 0) + 0.012 * Math.sin(clock * 0.9) + 0.15 * gone, WORD.z); w.scale.setScalar(k);
      const { parts, more } = w.userData; parts.forEach((m, n) => { const s = pop(at, from + n * 0.25, 0.45); m.visible = s > 0.01; m.scale.setScalar(Math.max(0.001, s)); }); const s = after(at, from + parts.length * 0.2 + 0.15, 0.35); more.visible = s > 0.01; more.material.opacity = s * k; more.material.color.set(CREAM).lerp(this.ink ??= new THREE.Color('#3a1c10'), smooth((this.day - 0.35) / 0.4));
    };
    const one = (n, at, gone) => {
      const step = this.plan.steps[n], left = step.act === 'sun' || step.act === 'together' ? 0.4 : 0; if (step.rows) { say(step.rows, this.sec(step.wordAt), at, gone, left, step.act === 'bye' ? 0.25 : 0); return; }
      const L = step.lines, k = L.findLastIndex((l) => at > l.key), l = L[k]; if (l) say(this.plan.steps.find((s) => s.act === l.act)?.rows, l.key, at, Math.max(gone, after(at, Math.min(L[k + 1]?.key ?? 99, l.to + 2.2) - 0.35, 0.3)), left);
    };
    const b = this.origin(i); if (b && t < 0.4) one(b.i, b.t + t, after(t, 0, 0.35)); one(i, t, 0);
  },
});
