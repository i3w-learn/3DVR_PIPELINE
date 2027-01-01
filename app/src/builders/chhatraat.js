/**
 * "Twinkle, twinkle, little star": the girl of the magic words and of the
 * feelings and her friend on the roof of their home at night, and the star that
 * comes to play the song with them. The lines are sung; every act goes by the
 * second its word is sung (the plan comes from tools/build/rhymetwinkle.js, the
 * seconds from tools/build/twinkle-times.json and the clips themselves).
 *
 * The sky is in chhatraat-sky.js, the roof in chhatraat-place.js, the star in
 * chhatraat-star.js, the diamond in chhatraat-heera.js, the children in
 * chhatraat-kids.js, the game in chhatraat-khel.js.
 *
 * LIGHT. The moon is the stage's sun: cool, from the left, with soft shadows.
 * The star's own light goes with it, golden and without shadows, and grows on
 * every "twinkle". A soft warm light stays on the two faces in every step.
 *
 * FLOW. It is one piece, like a small film. Everything is a sum of the second of
 * the step, and in the first second or so of a step it is mixed out of the last
 * step going on (`flow`): star, diamond, Earth, words, the nearness of the set,
 * and each joint of the children. So nothing jumps, a pause holds all still, and
 * Back, Next and a photograph always show the same.
 */
import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { getReady } from './get-ready.js';
import { loadOutlines } from './letter3d.js';
import { feel, settle, trail } from './jadu-folk.js';
import { glowStar, letGo, sprites, studioLight } from './finish-kit.js';
import { letPeopleGo } from './manghar-skin.js';
import { BED, BEDS, BOWL_AT, F, LAMP_AT, Roof } from './chhatraat-place.js';
import { MOON, NightSky } from './chhatraat-sky.js';
import { Star } from './chhatraat-star.js';
import { Heera } from './chhatraat-heera.js';
import { Kids } from './chhatraat-kids.js';
import { StarKhel } from './chhatraat-khel.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const after = (t, from, over = 0.3) => smooth((t - from) / over);
const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
const pop = (t, from, over = 0.4) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** A push that comes to rest on a spring. */
const spring = (t, from, quick = 9, calm = 3.2) => (t <= from ? 0 : Math.exp(-(t - from) * calm) * Math.sin((t - from) * quick));
/** Two sets of numbers, `k` of the way from one to the other, however deep they lie. */
const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : b && typeof b === 'object' ? Object.fromEntries([...new Set([...Object.keys(a ?? {}), ...Object.keys(b)])].map((n) => [n, blend(a?.[n], b[n] ?? (typeof a?.[n] === 'number' ? 0 : a?.[n]), k)])) : b);

/** The set stands so much further off than its numbers say; a close moment brings it nearer. */
const BACK = 0.25;
/** The star's own place when it plays with them: big, near, low enough to be a friend. And beside the diamond, high over the world, and by the moon. */
const HOME = { x: 0.98, y: 1.66, z: -2.35, size: 0.6 }, BESIDE = { x: 0.6, y: 1.78, z: -2.4, size: 0.5 }, GEM = { x: 1.44, y: 2.44, z: -2.5, size: 0.35 }, RISES = { x: 1.86, y: 2.3, z: -3.7, size: 0.58 }, TOP = { x: 1.38, y: 3.66, z: -4.3, size: 0.56 }, ABOVE = { x: MOON.x + 1.95, y: MOON.y + 0.1, z: MOON.z + 0.3, size: 0.62 };
/** How long a new step is mixed out of the last one. */
const FLOW = 1.3, LONG_FLOW = 1.9;
/** The word in the sky over them. */
const WORD = { x: -0.7, y: 2.66, z: -3.3, cap: 0.3, row: 0.4, hindi: 0.15 }, GOLD = '#ffc53a', CREAM = '#fff1d2';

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
  // Gold: paler at the top of a letter, deep at its foot, dark on its sides.
  const p = geometry.getAttribute('position'), tone = new Float32Array(p.count * 3), n = geometry.getAttribute('normal');
  for (let i = 0; i < p.count; i += 1) { const k = clamp01(p.getY(i) / cap), front = smooth((n.getZ(i) - 0.2) / 0.7), up = 0.5 + 0.5 * n.getY(i), v = mix(0.3 + 0.28 * up, 0.8 + 0.26 * k, front); tone.set([v, v * mix(0.86, 1.02, k), v * mix(0.6, 1.25, k)], i * 3); }
  geometry.setAttribute('color', new THREE.BufferAttribute(tone, 3)); geometry.clearGroups();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, vertexColors: true, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false, wide: (pen - 0.06) * size };
  return mesh;
}

/** The Devanagari face the cards use too (glyph.js): fetched once. */
let hindiFace = null;
const loadHindi = () => (hindiFace ??= new FontFace('JaduHindi', 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)').load().then((f) => { document.fonts.add(f); }).catch((e) => console.error('[chhatraat] could not load the Hindi letters', e)));
/** Flat letters, set by the browser's own shaper so every sign sits where it should: Hindi, or the small words of a line. */
function flatWord(text, tall, hindi = true) {
  const SIZE = 128, PAD = 40, canvas = document.createElement('canvas'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; canvas.width = canvas.height = 2;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: CREAM, transparent: true, depthWrite: false, fog: false, toneMapped: false })); mesh.userData = { castShadow: false, receiveShadow: false }; mesh.renderOrder = 4;
  const draw = () => {
    const c = canvas.getContext('2d'), font = hindi ? `${SIZE}px "JaduHindi", sans-serif` : `800 ${SIZE}px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif`; c.font = font; canvas.width = Math.ceil(c.measureText(text).width + PAD * 2); canvas.height = Math.ceil(SIZE * 1.9);
    c.font = font; c.textBaseline = 'alphabetic'; c.fillStyle = c.strokeStyle = '#ffffff'; c.lineWidth = hindi ? 5 : 0.01; c.lineJoin = 'round'; c.fillText(text, PAD, SIZE * 1.25); if (hindi) c.strokeText(text, PAD, SIZE * 1.25); map.needsUpdate = true;
    const metre = tall / (SIZE * (hindi ? 0.62 : 0.72)); mesh.userData.size = [canvas.width * metre, canvas.height * metre]; mesh.scale.set(...mesh.userData.size, 1);
  };
  if (hindi) loadHindi().then(draw); else draw(); return mesh;
}

AFRAME.registerComponent('chhatraat', {
  schema: { plan: { type: 'string', default: '' } },

  init() {
    this.plan = JSON.parse(this.data.plan); let from = 7.3; this.starts = this.plan.steps.map((s) => { const at = from; from += s.length; return at; });
    const root = new THREE.Group(), set = new THREE.Group(), far = new THREE.Group(); root.add(far, set); Object.assign(this, { root, set });
    this.light = studioLight(root, { color: '#93a8ff', strong: 0.9, from: [3.4, 3.4, -5.6] });
    this.sky = new NightSky(far); this.roof = new Roof(this.el, root, set); this.star = new Star(set); this.gem = new Heera(set);
    this.gold = new THREE.PointLight('#ffb04a', 0, 9, 1.7); this.gold.castShadow = false; this.kind = new THREE.PointLight('#ffc79a', 0, 3.2, 1.3); this.kind.castShadow = false; set.add(this.gold, this.kind);
    this.sparks = sprites(80, glowStar(), { order: 4, glow: 0.4 }); set.add(this.sparks.mesh);
    this.kids = new Kids(set); this.game = new StarKhel({ el: this.el, root }); this.game.worn = this.roof.lime.userData.worn;
    this.world = { star: (i, t) => this.where(i, t), clock: (i, t) => this.starts[i] + t, won: (i) => (this.last && this.last.i === i && this.now?.i !== i ? this.last.won : Math.min(this.game.right, this.game.fifth)), origin: (i) => this.origin(i), room: (i, t) => this.room(i, t) };
    this.words = new Map(); this.gone = false;
    loadOutlines().then((font) => {
      if (this.gone) return;
      for (const { rows, hindi, lines } of this.plan.steps) {
        const word = (list) => { const g = new THREE.Group(), parts = list.map((r, i) => { const m = solidWord(font, r, GOLD, WORD.cap); m.position.y = (list.length - 1 - i) * WORD.row; g.add(m); return m; }); g.visible = false; g.userData.parts = parts; set.add(g); return g; };
        const key = rows?.join(' '); if (key && !this.words.has(key)) { const g = word(rows), hi = flatWord(hindi, WORD.hindi); hi.position.set(0, -0.2, 0.03); g.add(hi); g.userData.more = [hi]; this.words.set(key, g); }
        for (const l of lines ?? []) { if (!l.said || this.words.has(l.said.join('|'))) continue; const g = word([l.said[1]]), more = [l.said[0], l.said[2]].map((text, i) => { const m = flatWord(text || ' ', text.length > 14 ? 0.15 : 0.165, false); m.position.set(0, i ? -0.2 : WORD.cap + 0.13, 0.03); g.add(m); return m; }); g.userData.more = more; g.userData.long = l.said[0].length > 14; this.words.set(l.said.join('|'), g); }
      }
    });
    this.el.setObject3D('play', root);
  },

  /** Prints, shaders and the game's small pictures are made in the dark, before the first word (get-ready.js). */
  getReady(how) { return getReady(this, how, () => this.game.done); },

  remove() {
    this.gone = true; this.game.remove(); this.kids.remove(); this.light.remove(); this.sky.remove(); this.roof.remove(); this.star.remove(); this.gold.dispose(); this.kind.dispose(); this.sparks.mesh.removeFromParent(); this.sparks.dispose();
    this.root.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m?.[k]?.dispose?.(); m?.dispose?.(); } });
    letPeopleGo(); letGo(); this.el.removeObject3D('play');
  },

  /** The language the class is hearing: a headset only knows it from the folder of the clip that is playing. */
  spoken() { const clip = document.querySelector('#voice')?.components?.sound?.data?.src ?? ''; return /audio\/([a-z]+)\//.exec(String(clip))?.[1] ?? document.body.dataset.lang ?? 'en'; },

  tick(time, delta) {
    const number = clamp(stepNumber(), 1, this.plan.steps.length), i = number - 1, step = this.plan.steps[i], t = stepSeconds(), sec = Math.max(0, delta ?? 16) / 1000, clock = this.clock = this.starts[i] + t, scene = this.el.sceneEl, kids = this.kids;
    // Where the lesson was when this step began: the new step grows out of that, also after Back and Next.
    if (this.now && this.now.i !== i) this.last = this.now;
    this.light.tick(); this.game.see(number, step, t, this.spoken()); if (scene.renderer) this.game.portraits(scene.object3D, scene.renderer);
    this.now = { i, t, won: Math.min(this.game.right, this.game.fifth), room: this.game.room(t) };
    this.set.position.z = this.flow(i, t, (n, at) => this.near(this.plan.steps[n], at)) - BACK;
    this.world.gem = this.stone(i, t) ? [this.stone(i, t).x, this.stone(i, t).y, this.stone(i, t).z + this.set.position.z] : null;
    // Where the children were a moment ago, so that hair and cloth follow late; then now.
    const spot = (w) => { const b = w.group.position, h = w.hips.position; return { x: b.x + h.x, y: b.y + h.y, z: b.z + h.z, turn: 2 * Math.atan2(w.group.quaternion.y, w.group.quaternion.w) + w.body.rotation.y + w.head.rotation.y * 0.7 }; };
    kids.act(this.plan, i, Math.max(0, t - 0.13), this.world); const was = kids.both.map(spot); kids.act(this.plan, i, t, this.world);
    kids.both.forEach((w, n) => { const now = spot(w), a = was[n], yaw = 2 * Math.atan2(w.group.quaternion.y, w.group.quaternion.w), c = Math.cos(yaw), s = Math.sin(yaw), dx = a.x - now.x, dz = a.z - now.z, turn = Math.atan2(Math.sin(a.turn - now.turn), Math.cos(a.turn - now.turn)); trail(w, { x: c * dx - s * dz, y: a.y - now.y, z: s * dx + c * dz, turn }, clock); if (kids.lying[n] > 0) for (const p of w.plaits) { const up = p.userData.s < 0; p.rotation.z = mix(p.rotation.z, up ? 0.5 : -0.3, kids.lying[n]); p.rotation.x = mix(p.rotation.x, up ? 0.62 : 0.5, kids.lying[n]); } settle(w); feel(w, sec, clock); w.skinOf.sync(); this.roof.draw(n, kids.cover[n], kids.tuck[n], clock); });

    const q = this.pose(i, t); this.star.show(q, clock); this.star.dust((at) => this.where(i, at), t, clock); const seen = q.size > 0.05 ? 1 : 0, flat = !scene.renderer?.xr?.isPresenting;
    const gem = this.stone(i, t); this.gem.show(gem && { ...gem, turn: clock * 0.55, lean: 0.12 + 0.05 * Math.sin(clock * 0.8), star: [q.x, q.y, q.z], flare: q.flare });
    this.gold.position.set(q.x - 0.12, q.y - 0.02, q.z + 0.5); this.gold.intensity = seen * (q.behind > 0.5 ? 0.6 : 1) * (2.3 + 2.6 * q.flare);
    // A soft warm light on their faces whatever the star does: more of it when the star is far; less when they sleep.
    const gone = clamp01((Math.hypot(q.x + 0.6, q.y - 1.2, q.z + 2.1) - 2.0) / 1.6), asleep = Math.min(...kids.lying); this.kind.position.set(-0.3, mix(1.5, 1.35, asleep), -0.95); this.kind.intensity = (0.85 + 0.75 * (seen ? gone : 1)) * mix(1, 0.62, asleep);
    this.roof.show(clock, { x: q.x, y: q.y, z: q.z, size: q.size, turn: q.roll ?? 0, flare: q.flare, ring: this.touched(step, t), seen: q.behind > 0.5 ? 0.02 : 1, eye: [0, 1.0, 0.45 - this.set.position.z] }, step.act === 'night' ? mix(1, 0.42, after(t, step.at.night + 9.4, 2.6)) : 1);
    this.sky.show(clock, { answer: 0.6 * q.flare, earth: this.world_(i, t), camera: scene.camera, flat });
    this.game.show(t, sec, { star: { x: q.x, y: q.y, z: q.z + this.set.position.z, size: q.size }, friends: number > 5 ? (n) => (this.plan.steps[this.origin(i)?.i]?.number > 5 ? this.flow(i, t, (s, at) => this.friend(s, at, n)) : this.friend(i, t, n)) : null, at: { x: number === 8 ? -0.35 : number > 5 ? -0.72 : -0.66, y: number === 8 ? 1.74 : 1.92, z: -2.42, size: 0.94 }, clock });
    this.shades(gem); this.sparks.begin(); this.rain(i, t); if (gem?.size > 0.05) for (let n = 0; n < 5; n += 1) { const k = Math.max(0, Math.sin(clock * (1.7 + 0.3 * n) + n * 2.3)) ** 10, a = n * 2.4 + 0.7; if (k > 0.03) this.sparks.add(gem.x + Math.cos(a) * gem.size * 0.62, gem.y + 0.12 * gem.size + Math.sin(a) * gem.size * 0.34, gem.z + gem.size * 0.75, 0.24 * k, 0.24 * k, ['#ffffff', '#cfe2ff', '#ffe3b0'][n % 3], k, clock * 0.2 + n); } this.sparks.end();
    this.write(i, t, clock);
  },

  /** A number (or a set of numbers) of step `i` at second `t`, mixed out of the last step going on while the new one begins. */
  flow(i, t, of) { const over = this.plan.steps[i].act === 'diamond' ? LONG_FLOW : FLOW, b = t < over ? this.origin(i) : null; return b ? blend(of(b.i, b.t + t), of(i, t), smooth(t / over)) : of(i, t); },
  /** How far the children stand aside for the cards. A step that is over leaves them where they were. */
  room(i, t) { if (this.now?.i === i) return this.game.room(t); const l = this.last; if (l?.i !== i) return 0; return l.room * (1 - after(t, l.t, 0.9)); },
  /** Which step was before step `i`, and its second when it was left: by itself that is its end. */
  origin(i) { const l = this.last; return l && this.now?.i === i ? l : i > 0 ? { i: i - 1, t: this.plan.steps[i - 1].length, won: Infinity } : null; },

  /** How much nearer the whole set comes. Never while the Earth rises: then only the star and the globe move. */
  near(step, t) {
    const L = step.lines ?? [], end = L.at(-1)?.words?.at(-1)?.[1] ?? 0, a = step.act, one = (from, to, fade = 1.3) => during(t, from, to, fade);
    if (a === 'hello') return 0.3 * one(step.at.comes + 0.4, step.at.comes + 5.4); if (a === 'twinkle' || a === 'wonder') return 0.36 * one(0, end + 2.2); if (a === 'again') return 0.36 * one(0, end + 0.9);
    if (a === 'together') return L.concat({ from: step.at.dance[0] + 0.6, to: step.at.dance[1] - 0.7 }).reduce((k, l, n) => Math.max(k, [0.22, 0.4, 0, 0, 0.3, 0.4, 0.16][n] * one(l.from - 0.9, l.to + 0.5)), 0); if (a === 'night') return 0.3 * after(t, step.at.night + 2.2, 2.4) ; return 0;
  },

  /* ------------------------------------------------------------ the star -- */

  /** How bright a word lights it: each "twinkle" of the song, and a few of its own afterwards. */
  flare(step, t) {
    let k = 0; for (const l of step.lines ?? []) if (l.act === 'twinkle') for (const [from, to] of l.words.slice(0, 2)) k = Math.max(k, after(t, from - 0.08, 0.22) * (1 - 0.35 * after(t, from + 0.25, 0.5)) * (1 - after(t, to, 0.5)));
    for (const [at, much] of step.glints ?? []) k = Math.max(k, much * after(t, at, 0.3) * (1 - after(t, at + 0.35, 0.9)));
    return k;
  },
  /** Seconds since the last "twinkle" or glint began. */
  touched(step, t) { let last = -99; for (const l of step.lines ?? []) if (l.act === 'twinkle') for (const [from] of l.words.slice(0, 2)) if (from <= t) last = Math.max(last, from); for (const [at] of step.glints ?? []) if (at <= t) last = Math.max(last, at); return t - last; },
  /** How far its mouth is open: by the notes of the song. */
  sung(step, t) { let k = 0; for (const [from, to, much] of step.notes ?? []) if (t > from - 0.1 && t < to + 0.1) k = Math.max(k, much * after(t, from - 0.04, 0.09) * (1 - after(t, to - 0.1, 0.1))); return k; },
  /** How far a line of one act is under way, 0 to 1: it comes with the line and goes with the next, or stays to the end of a step that has only this line. */
  line(step, t, act, early, over, late = 1.3) { let k = 0; for (const l of step.lines ?? []) if (l.act === act) k = Math.max(k, after(t, l.from + early, over) * (step.lines.length > 1 ? 1 - after(t, l.to - 0.35, late) : 1)); return k; },

  /** Where it is at second `t`: only its way, for the dust behind it, the eyes and the game too. */
  where(i, t) { return this.flow(i, t, (n, at) => this.way(n, at)); },
  way(i, t) {
    const step = this.plan.steps[i], a = step.act, clock = this.starts[i] + t, bob = 0.026 * Math.sin(clock * 1.5), H = HOME, p = { ...H, behind: 0 };
    if (a === 'hello') {
      // Behind the parapet; it peeps; ducks; and comes up over it in a bow.
      const { peep, comes } = step.at, up = after(t, peep - 0.9, 0.7) * (1 - after(t, comes - 0.5, 0.4)), k = after(t, comes, 1.35);
      return { x: mix(1.1, H.x, k) + 0.12 * Math.sin(Math.PI * k), y: mix(mix(0.1, 1.0, up), H.y, k) + 0.75 * Math.sin(Math.PI * k) + bob * k, z: mix(-4.75, H.z, smooth(k * 1.05)), size: t < peep - 1.2 ? 0 : mix(0.42, H.size, k), behind: k < 0.15 ? 1 : 0 };
    }
    for (const l of step.lines ?? []) if (l.act === 'high') {
      // Up above the world: to its side first, then in a bow over the top, there on the word "high".
      const [, high] = l.words, one = after(t, l.from, Math.max(1.4, (high[0] - l.from) * 0.42)), two = after(t, high[0] - 0.55, 1.5), back = step.lines.length > 1 ? 1 - after(t, l.to - 0.5, 1.8) : 1;
      for (const n of ['x', 'y', 'z', 'size']) p[n] = mix(H[n], mix(mix(H[n], RISES[n], one), TOP[n], two), back); p.y += 0.16 * Math.sin(Math.PI * two) * back;
    }
    const beside = this.line(step, t, 'diamond', -0.2, 1.5, 1.6); if (beside > 0) for (const n of ['x', 'y', 'z', 'size']) p[n] = mix(p[n], BESIDE[n], beside);
    // The wonder lifts it: towards the end of step 3 it already looks up and begins to rise.
    if (a === 'wonder') p.y += 0.16 * after(t, step.length - 1.4, 1.4);
    // Before the whole song, one loop in the air.
    if (a === 'together') { const from = step.lines[0].from, k = clamp01((t - from + 3.4) / 2.0), e = smooth(k) * Math.PI * 2; p.x += 0.3 * Math.sin(e); p.y += 0.24 * (1 - Math.cos(e)); const [d0, d1] = step.at.dance, ring = during(t, d0, d1, 0.7), beats = ((t - d0) / step.beat) * Math.PI; p.x += 0.14 * Math.sin(beats / 2) * ring; p.y += 0.09 * Math.abs(Math.sin(beats / 2)) * ring; }
    if (a === 'night') { const n = step.at.night, down = after(t, n + 1.5, 2.6), k = after(t, n + 9.3, 3.6); p.y -= 0.16 * down; p.x -= 0.1 * down; /* First away into the depth of the sky, so that it is small, then over the words to its place. */ const deep = smooth(k * 1.7), over = smooth((k - 0.3) / 0.7); for (const c of ['x', 'y', 'z', 'size']) p[c] = mix(p[c], ABOVE[c], c === 'x' ? over : deep); p.x += 2.6 * Math.sin(Math.PI * clamp01(k * 1.15)) * deep * (1 - over); p.y += 1.3 * Math.sin(Math.PI * k) * deep; }
    p.y += bob; return p;
  },

  pose(i, t) { return this.flow(i, t, (n, at) => this.face(n, at)); },
  face(i, t) {
    const step = this.plan.steps[i], at = this.way(i, t), b = this.way(i, Math.max(0, t - 0.09)), vx = (at.x - b.x) / 0.09, vy = (at.y - b.y) / 0.09, fast = clamp01(Math.hypot(vx, vy) / 1.6), clock = this.starts[i] + t, a = step.act, f = this.flare(step, t), m = this.sung(step, t), G = this.game, own = G.number === i + 1 && this.now?.i === i, won = this.world.won(i), glad = own ? G.glad(t) : won < Infinity ? during(t, won, won + 2.4, 0.35) : 0;
    const q = { ...at, flare: f, roll: clamp(-vx * 0.22, -0.5, 0.5) + 0.035 * Math.sin(clock * 0.9), yaw: -0.2, nod: 0, squash: -0.05 * fast + 0.012 * Math.sin(clock * 1.9), look: [-0.7, -0.25], lids: [0, 0], joy: 0.25, brow: 0, brow1: 0, mouth: { open: 0, wide: 0.55, up: 1, round: 0 } };
    // It blinks, softly, now and then; between the lines it looks from one child to the other, and at you.
    const beat = (clock + 1.3) % 3.7, blinkK = beat < 0.09 ? smooth(beat / 0.09) : beat < 0.26 ? 1 - smooth((beat - 0.11) / 0.15) : 0, turn = (clock * 0.14) % 1, us = during(turn, 0.55, 0.85, 0.04); { const b = blinkK * (1 - clamp01(f * 2.5)); q.lids = [b, b]; } q.look = [mix(-0.7 + 0.22 * Math.sin(clock * 0.8), 0, us), mix(-0.25, -0.05, us)]; q.yaw = mix(-0.22, -0.02, us);
    if (m > 0) q.mouth = { open: 0.12 + 0.75 * m, wide: 0.1, up: 0.55, round: 0.35 * m };
    for (const [from, , loud] of step.notes ?? []) if (t > from - 0.1 && t < from + 1.2) { q.squash += 0.045 * loud * spring(t, from - 0.04, 9, 4.5); q.roll += 0.012 * Math.sin(from * 40) * spring(t, from, 7, 3); }
    if (a === 'hello') {
      const { peep, comes } = step.at, wink = during(t, peep + 0.15, peep + 0.75, 0.13), here = t > comes; q.yaw = -0.15; q.look = here ? [mix(-0.8, 0, during(t, comes + 0.5, comes + 1.6, 0.3)), -0.15] : [mix(-0.9, 0, after(t, peep - 0.3, 0.2)), 0.1];
      q.lids = [q.lids[0], Math.max(q.lids[1], wink)]; q.brow = 0.5 * during(t, peep - 0.6, comes - 0.6, 0.2) + 0.4 * during(t, comes + 0.5, comes + 1.9, 0.3); q.brow1 = -0.5 * wink; q.roll += 0.2 * during(t, peep, comes - 0.5, 0.25) - 0.1 * spring(t, comes + 1.35, 7); q.squash += 0.14 * spring(t, comes + 1.3, 11, 4);
      q.joy = 0.3 + 0.35 * during(t, comes + 0.5, comes + 4, 0.3); q.mouth = here ? { open: 0.75 * during(t, comes + 0.5, comes + 4, 0.3), wide: 0.75, up: 1, round: 0 } : { open: 0, wide: 0.8, up: 1.2, round: 0 }; q.flare = Math.max(f, 0.75 * during(t, comes + 0.4, comes + 2.1, 0.5)); for (let n = 0; n < 4; n += 1) q.y += 0.05 * Math.sin(Math.PI * clamp01((t - comes - 1.3 - n * 0.62) / 0.42));
    }
    for (const l of step.lines ?? []) {
      if (t < l.from - 1 || t > l.to + 1.2) continue; const w = l.words;
      if (l.act === 'twinkle') { const star = w[2]; [w[0], w[1]].forEach((one, n) => { q.squash += 0.1 * spring(t, one[0] - 0.05, 9, 3); q.roll += (n ? -0.17 : 0.17) * during(t, one[0] - 0.05, one[1] + 0.15, 0.35); q.y += 0.07 * Math.sin(Math.PI * clamp01((t - one[0]) / 0.6)); }); const bow = during(t, star[0] - 0.05, star[1] + 0.5, 0.55); q.nod += 0.5 * bow; q.y -= 0.05 * bow; q.flare = Math.max(q.flare, 0.45 * bow); q.look[1] -= 0.3 * bow; q.joy += 0.4 * bow + 0.3 * f; q.brow += 0.6 * f; }
      if (l.act === 'wonder') { const [how, , what] = w, end = w.at(-1)[1], ask = during(t, how[0], what[0] + 0.1, 0.5), tells = during(t, what[0] + 0.05, end + 1.3, 0.45); q.roll += 0.24 * ask - 0.26 * tells; q.brow += 0.7 * ask + 0.3 * tells; q.brow1 -= 0.5 * ask; q.look = [mix(q.look[0], -0.75, Math.max(ask, tells)), q.look[1]]; q.flare = Math.max(q.flare, 0.5 * tells); q.joy += 0.35 * tells; q.y += 0.04 * tells; }
      if (l.act === 'high') { const [, high] = w, up = after(t, high[0] + 0.8, 0.5) * (1 - after(t, l.to - 0.5, 0.8) * (step.lines.length > 1 ? 1 : 0)); q.flare = Math.max(q.flare, 0.8 * during(t, high[0], l.to + 1.6, 0.6)); q.joy += 0.5 * up; q.nod += 0.12 * up; q.look = [mix(q.look[0], -0.4, up), mix(q.look[1], -0.7, up)]; q.squash += 0.1 * spring(t, high[0] + 1.0, 10, 3.5); }
      if (l.act === 'diamond') { const [, gem, sky] = w, sees = during(t, gem[0] - 0.8, sky[0] + 0.2, 0.4); q.look = [mix(q.look[0], 0.95, sees), mix(q.look[1], 0.05, sees)]; q.yaw = mix(q.yaw, 0.22, sees); q.brow += 0.6 * sees; q.joy += 0.4 * sees; q.flare = Math.max(q.flare, 0.75 * during(t, gem[0] - 1.0, gem[1], 0.5), 0.7 * during(t, sky[0], sky[1] + 0.8, 0.4)); q.roll -= 0.1 * sees; }
    }
    if (a === 'high' && t > step.lines[0].to - 1.5) { q.look = [mix(-0.45, 0, us), -0.62]; q.nod += 0.12; }
    if (a === 'diamond') { const k = clamp01(t / LONG_FLOW); q.spin = -Math.PI * 2 * (1 - smooth(k)); }
    const end = step.lines?.at(-1)?.words.at(-1)[1]; if (end && a !== 'night' && !(m > 0)) q.mouth.open = Math.max(q.mouth.open, 0.55 * during(t, end + 0.5, end + 2.3, 0.35));
    if (a === 'again') { const k = during(t, end + 0.5, end + 2.8, 0.4); q.look = [mix(q.look[0], -0.2, k), mix(q.look[1], 0.9, k)]; }
    if (a === 'together') { const from = step.lines[0].from, k = clamp01((t - from + 3.4) / 2.0); if (k > 0 && k < 1) q.spin = -Math.PI * 2 * smooth(k); q.flare = Math.max(q.flare, 0.5 * during(t, from - 3.2, from - 1.2, 0.5), 0.7 * during(t, ...step.at.dance, 0.5), 0.8 * during(t, step.at.chord - 0.1, step.length + 1, 0.6)); q.roll += 0.16 * Math.sin(((t - step.at.dance[0]) / step.beat) * Math.PI) * during(t, ...step.at.dance, 0.6); q.joy += 0.6 * during(t, ...step.at.dance, 0.5) + 0.4 * during(t, end + 0.4, step.length + 1, 0.4); }
    if (a === 'night') {
      const n = step.at.night, kiss = during(t, n + 7.9, n + 9.1, 0.35), calm = after(t, n + 1.6, 2.5), yawn = during(t, n + 4.1, n + 5.7, 0.5), wink = own ? G.winks(t) : 0; q.look = [mix(q.look[0], -0.6, calm), mix(q.look[1], -0.75, calm)]; q.flare = Math.max(0.35 * during(t, 0.2, n, 0.4), 0.55 * kiss); q.lids = q.lids.map((v) => Math.max(v, 0.14 * calm, 0.95 * kiss, smooth(yawn * 1.6))); q.nod += 0.2 * calm + 0.14 * kiss; q.joy = 0.3;
      q.mouth = yawn > 0.05 ? { open: 0.55 * yawn, wide: 0.1, up: 0.4, round: 0.6 * yawn } : kiss > 0.05 ? { open: 0.14 * kiss, wide: 0, up: 0.4, round: 1 * kiss } : { open: 0.5 * during(t, 0.3, n + 1.2, 0.3), wide: 0.6, up: 1, round: 0 }; q.lids[1] = Math.max(q.lids[1], wink); q.brow1 = -0.5 * wink; q.roll += 0.2 * wink;
    }
    if (glad > 0) { q.flare = Math.max(q.flare, 0.95 * glad); q.joy = Math.max(q.joy, 0.8 * glad); if (a !== 'night') { q.mouth = { open: 0.7 * glad, wide: 0.75, up: 1, round: 0 }; q.squash += 0.05 * Math.sin((t - won) * 10) * glad; q.roll += 0.12 * Math.sin((t - won) * 5) * glad; } }
    if (own && G.warmStar > 0.02) { q.size *= 1 + 0.07 * G.warmStar; q.flare = Math.max(q.flare, 0.5 * G.warmStar); }
    q.roll += q.spin ?? 0; q.spin = 0; q.joy = clamp01(q.joy); return q;
  },

  /** The Earth beyond the parapet. When its step is over it sinks again. */
  world_(i, t) {
    const one = (n, at) => { for (const l of this.plan.steps[n].lines ?? []) if (l.act === 'high') { const [, high] = l.words, stay = this.plan.steps[n].lines.length < 2, k = after(at, l.from + 0.35, Math.max(2, (high[0] - l.from) * 0.62)) * (stay ? 1 : 1 - after(at, l.to - 0.2, 1.7)); if (k > 0) return { k, spin: mix(-0.75, 0.06, smooth((at - l.from) / Math.max(3, high[0] - l.from))) + 0.012 * (at - l.from), warm: after(at, high[0], 0.6) * k }; } return null; };
    let e = one(i, t); const b = this.origin(i); if (!e && b && t < 2.2) { e = one(b.i, b.t + t); if (e) e.k *= 1 - after(t, 0, 2.1); }
    return e && e.k > 0.002 ? { x: 2.35, y: mix(-2.6, 1.72, e.k), z: -8.6, size: 2.35, spin: e.spin, warm: e.warm } : null;
  },

  /** The diamond: born out of the star's light, and gone back into it. */
  stone(i, t) {
    const one = (n, at) => { const step = this.plan.steps[n]; for (const l of step.lines ?? []) if (l.act === 'diamond') { const [, gem] = l.words, stay = step.lines.length < 2, k = after(at, gem[0] - 1.05, 1.15); if (k > 0) return stay ? k : at < l.to + 0.4 ? k : 0; } return 0; };
    let k = one(i, t); const b = this.origin(i); if (b && t < 1.4 && this.plan.steps[i].act !== 'diamond') k = Math.max(k, one(b.i, b.t + t) * (1 - after(t, 0, 1.2))); if (k <= 0.003) return null;
    const s = this.where(i, t), bow = Math.sin(Math.PI * k); return { x: mix(s.x, GEM.x, k), y: mix(s.y, GEM.y, k) + 0.12 * bow + 0.02 * Math.sin(this.starts[i] * 1.3 + t * 1.3) * k, z: mix(s.z - 0.16, GEM.z, k), size: GEM.size * k ** 0.8 * (1 - this.melts(i, t)) };
  },
  /** In the whole song the diamond goes out as the dance begins: how far, 0 to 1. */
  melts(i, t) { const { at } = this.plan.steps[i]; return at?.dance ? after(t, at.dance[0] - 0.3, 0.7) : 0; },
  /** What it was made of rains down over the two, in many small lights. */
  rain(i, t) {
    const { at } = this.plan.steps[i]; if (!at?.dance) return; const from = at.dance[0] - 0.25, colours = ['#ffffff', '#cfe2ff', '#ffe3b0', '#ffd0ea', '#c8fff0'], r = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let n = 0; n < 72; n += 1) {
      const born = from + 0.75 * r(n, 1), long = 1.7 + 1.1 * r(n, 2), k = (t - born) / long; if (k <= 0 || k >= 1) continue; const go = 1 - (1 - k) ** 2.2, x0 = GEM.x + (r(n, 3) - 0.5) * 0.45, y0 = GEM.y + (r(n, 4) - 0.5) * 0.24, x1 = -0.67 + (r(n, 5) - 0.5) * 1.5, y1 = 0.35 + 0.6 * r(n, 6), size = (0.07 + 0.08 * r(n, 7)) * (0.65 + 0.35 * Math.sin(t * 13 + n * 2));
      this.sparks.add(mix(x0, x1, go) + 0.03 * Math.sin(t * 3 + n), mix(y0, y1, k * k) + 0.34 * Math.sin(Math.PI * k) , mix(GEM.z, -1.72 - 0.5 * r(n, 8), go), size, size, colours[n % 5], after(t, born, 0.15) * (1 - after(k, 0.86, 0.14)), t * 1.5 + n);
    }
  },

  /** The small friends in the sky: [how far each is there, how brightly it answers]. They answer the star a moment later, one after another. */
  friend(i, t, n) {
    const step = this.plan.steps[i], late = 0.28 + 0.07 * n, f = this.flare(step, t - late); if (step.act !== 'again') return [step.act === 'night' ? mix(1, 0.75, after(t, 2, 3)) : 1, Math.max(f, step.act === 'together' ? 0.7 * during(t, step.lines.at(-1).words.at(-1)[1] + 0.3 + 0.12 * n, step.length + 1, 0.5) : 0.12)];
    const [one, two] = step.lines[0].words, end = step.lines.at(-1).words.at(-1)[1], born = n < 4 ? one[0] + 0.35 + 0.16 * n : two[0] + 0.3 + 0.16 * (n - 4); return [Math.max(0, pop(t, born, 0.6)), Math.max(f, 0.8 * during(t, born, born + 1.0, 0.25), during(t, end + 0.7 + 0.22 * n, end + 1.6 + 0.22 * n, 0.25))];
  },

  /** The words in the sky: one word of a step, or in the longer songs each line as it is sung, its own word in gold. */
  write(i, t, clock) {
    for (const w of this.words.values()) w.visible = false;
    const step = this.plan.steps[i], L = step.lines?.filter((l) => l.said) ?? [];
    const say = (key, at, size, gone, act, bigAt = at, moreAt = null, step = this.plan.steps[i]) => {
      const w = this.words.get(key), k = 1 - gone; if (!w || size <= 0.01 || k <= 0.01) return; w.visible = true; const wide = act === 'high' || act === 'diamond', Y = step.yours?.[this.game.lang] ?? 99, asks = step.game?.cards && act === step.act ? after(t, Y - 0.35, 0.8) : 0, sleep = act === 'night' ? after(t, step.at.night + 8.3, 3) : 0;
      w.position.set(w.userData.long ? -0.36 : mix(wide ? -0.92 : WORD.x, -0.62, asks) + 0.36 * sleep, WORD.y - (act === 'high' ? 0.12 : 0) + 0.6 * asks + 0.012 * Math.sin(clock * 0.9) + 0.12 * gone, WORD.z); w.scale.setScalar(k);
      const { parts, more } = w.userData; parts.forEach((m, n) => { const s = pop(t, bigAt + n * 0.2, 0.45); m.visible = s > 0.01; m.scale.setScalar(Math.max(0.001, s)); }); more.forEach((m, n) => { const s = moreAt ? after(t, moreAt[n], 0.3) : after(t, at + parts.length * 0.2 + 0.15, 0.35); m.visible = s > 0.01; m.material.opacity = s * k; });
    };
    // What the last step left goes up and away.
    const b = this.origin(i); if (b && t < 0.4) { const p = this.plan.steps[b.i], last = p.lines?.filter((l) => l.said) ?? []; if (!last.length) { const w = t; t = b.t + w; say(p.rows?.join(' '), p.wordAt, 1, after(w, 0, 0.35), p.act, p.wordAt, null, p); t = w; } }
    if (!L.length) { say(step.rows?.join(' '), step.wordAt, 1, 0, step.act); return; }
    const n = L.findLastIndex((l) => t > l.from - 0.2); if (n < 0) return; const l = L[n], leave = L[n + 1] ? Math.min(L[n + 1].from - 0.55, l.words.at(-1)[1] + 1.2) : l.words.at(-1)[1] + (step.act === 'together' ? 0.6 : 0.5); say(l.said.join('|'), l.from - 0.2, 1, after(t, leave, 0.32), l.act, l.key - 0.08, [l.from - 0.2, l.keyEnds - 0.1]);
    if (step.act === 'together' && n === L.length - 1 && t > leave + 0.35) say(step.rows.join(' '), leave + 0.4, 1, 0, step.act);
  },

  /** What stands on the floor darkens it. */
  shades() {
    const u = this.roof.under, c = '#0a0a1c'; u.begin(); for (const [bx, bz] of BEDS) { u.add(bx, F + 0.004, bz, BED.long + 0.35, BED.wide + 0.5, c, 0.62); for (const x of [-1, 1]) for (const z of [-1, 1]) u.add(bx + (x * BED.long) / 2, F + 0.006, bz + (z * BED.wide) / 2, 0.17, 0.17, c, 0.8); }
    u.add(BOWL_AT[0], F + 0.005, BOWL_AT[1], 0.5, 0.46, c, 0.75); u.add(LAMP_AT[0], F + 0.005, LAMP_AT[1], 0.3, 0.28, c, 0.6); for (const [x, z, w] of [[1.72, -3.35, 0.72], [-2.95, -3.42, 0.62], [2.62, -3.3, 0.56], [3.45, -3.1, 0.5]]) u.add(x, F + 0.005, z, w, w, c, 0.75);
    const A = this.foot ??= new THREE.Vector3(); this.kids.both.forEach((who) => { who.group.updateWorldMatrix(true, true); for (const leg of who.legs) { if (!leg.visible) continue; leg.userData.foot.getWorldPosition(A); const high = Math.max(0, A.y - F - who.ankle); u.add(A.x, F + 0.007, A.z - this.set.position.z + 0.03, 0.17 * (1 + high * 2), 0.24 * (1 + high * 2), c, 0.8 * Math.max(0, 1 - high / 0.24), who.group.rotation.y); } });
    u.end();
  },
});
